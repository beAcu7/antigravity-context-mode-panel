import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const APP_URI = 'ui://context-mode-app/app.html';
const APP_MIME = 'text/html;profile=mcp-app';
const APP_HTML_PATH = path.join(__dirname, 'app.html');

const SUPPORTED_VERSIONS = new Set([
  '2026-01-26',
  '2025-11-25',
  '2025-06-18',
  '2025-03-26',
  '2024-11-05',
]);

const MS_PER_DAY = 86_400_000;
const OUTPUT_CAP = 16384;
const BYTES_PER_TOKEN = 4;
const WINDOW_TOKENS = 200_000;
const STATS_DAYS = 7;
const RUN_LABEL_PREFIX = 'run.mjs:';
const INDEX_TOOLS = new Set(['ctx_index', 'ctx_search']);
const DB_TIMEOUT_MS = 5000;

const CALLS_WHERE = "tool IS NOT NULL AND kind <> 'cost' AND tool <> 'ctx_stats'";
const HOST_WHERE = "tool NOT LIKE 'ctx\\_%' ESCAPE '\\'";

let sqliteModPromise = null;
async function getSqlite() {
  if (!sqliteModPromise) {
    sqliteModPromise = import('node:sqlite').catch((err) => {
      sqliteModPromise = null;
      throw new Error(`node:sqlite is unavailable (Node.js >= 22.5 required; current ${process.version}): ${err?.message || err}`);
    });
  }
  return sqliteModPromise;
}

function getHomeDir() {
  if (process.platform === 'win32') {
    if (process.env.USERPROFILE) return process.env.USERPROFILE;
    if (process.env.HOMEDRIVE && process.env.HOMEPATH) {
      return process.env.HOMEDRIVE + process.env.HOMEPATH;
    }
  }
  return process.env.HOME || os.homedir();
}

function getDataRoot() {
  const override = process.env.CONTEXT_MODE_DATA_DIR;
  if (override && override.trim() !== '') {
    return path.resolve(override.trim());
  }
  return path.join(getHomeDir(), '.context-mode');
}

function getGeminiConfigDir() {
  return path.join(getHomeDir(), '.gemini', 'config');
}

function isPidAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    return err?.code === 'EPERM';
  }
}

function countLiveOwners(projectDir) {
  const ownersDir = path.join(projectDir, 'owners');
  if (!fs.existsSync(ownersDir)) return { totalFiles: 0, liveCount: 0, pids: [] };
  let entries = [];
  try {
    entries = fs.readdirSync(ownersDir);
  } catch {
    return { totalFiles: 0, liveCount: 0, pids: [] };
  }
  const pids = [];
  let totalFiles = 0;
  for (const name of entries) {
    if (!name.endsWith('.pid')) continue;
    totalFiles += 1;
    try {
      const txt = fs.readFileSync(path.join(ownersDir, name), 'utf8').trim();
      const pid = Number.parseInt(txt, 10);
      if (isPidAlive(pid)) pids.push(pid);
    } catch {}
  }
  return { totalFiles, liveCount: pids.length, pids };
}

function fileSizeSafe(filePath) {
  try {
    return fs.statSync(filePath).size;
  } catch {
    return 0;
  }
}

function fileMtimeSafe(filePath) {
  try {
    return fs.statSync(filePath).mtimeMs;
  } catch {
    return 0;
  }
}

function hasTable(raw, tableName) {
  try {
    const row = raw
      .prepare("SELECT 1 AS ok FROM sqlite_master WHERE (type = 'table' OR type = 'view') AND name = ?")
      .get(tableName);
    return Boolean(row?.ok);
  } catch {
    return false;
  }
}

function hasColumn(raw, tableName, colName) {
  try {
    const cols = raw.prepare(`PRAGMA table_info(${tableName})`).all();
    return cols.some((c) => c.name === colName);
  } catch {
    return false;
  }
}

function wayOf(tool) {
  if (INDEX_TOOLS.has(tool)) return 'index';
  return String(tool).startsWith('ctx_') ? 'sandbox' : 'replace';
}

function toolDisplayName(tool) {
  return String(tool).startsWith('ctx_') ? String(tool) : `hook ${tool}`;
}

function calcPct(saved, produced) {
  if (produced <= 0 || saved <= 0) return 0;
  return Number(((saved * 100) / Math.max(1, produced)).toFixed(1));
}

function formatYmd(dayIndex) {
  return new Date(dayIndex * MS_PER_DAY).toISOString().slice(0, 10);
}

async function openReadOnlyDb(dbPath) {
  const { DatabaseSync } = await getSqlite();
  return new DatabaseSync(dbPath, { readOnly: true, timeout: DB_TIMEOUT_MS });
}

async function openWritableDb(dbPath) {
  const { DatabaseSync } = await getSqlite();
  return new DatabaseSync(dbPath, { timeout: DB_TIMEOUT_MS });
}

function readSingleProjectFacts(raw, projectKey, projectDir, dbPath) {
  const hasEvents = hasTable(raw, 'events');
  const hasSources = hasTable(raw, 'sources');
  const hasSubagent = hasEvents && hasColumn(raw, 'events', 'subagent');
  const subagentExpr = hasSubagent ? 'subagent' : 'NULL AS subagent';

  const groups = hasEvents
    ? raw
        .prepare(
          `SELECT session_id, agent, ${subagentExpr}, COUNT(*) AS calls, ` +
            `COALESCE(SUM(sandbox_bytes), 0) AS produced, COALESCE(SUM(returned_bytes), 0) AS returned ` +
            `FROM events WHERE ${CALLS_WHERE} GROUP BY session_id, agent${hasSubagent ? ', subagent' : ''} ` +
            `ORDER BY agent, session_id`,
        )
        .all()
        .map((r) => {
          const produced = Number(r.produced || 0);
          const returned = Number(r.returned || 0);
          return {
            projectKey,
            session: String(r.session_id || ''),
            agent: String(r.agent || 'unknown'),
            subagent: r.subagent == null ? null : String(r.subagent),
            calls: Number(r.calls || 0),
            produced,
            returned,
            saved: Math.max(0, produced - returned),
          };
        })
    : [];

  const rawTools = hasEvents
    ? raw
        .prepare(
          `SELECT tool, COUNT(*) AS calls, COALESCE(SUM(sandbox_bytes), 0) AS produced, ` +
            `COALESCE(SUM(returned_bytes), 0) AS returned ` +
            `FROM events WHERE ${CALLS_WHERE} GROUP BY tool`,
        )
        .all()
        .map((r) => {
          const produced = Number(r.produced || 0);
          const returned = Number(r.returned || 0);
          return {
            name: String(r.tool || ''),
            calls: Number(r.calls || 0),
            produced,
            returned,
            saved: Math.max(0, produced - returned),
          };
        })
    : [];

  const kinds = {};
  if (hasEvents) {
    const kindRows = raw
      .prepare(
        `SELECT kind, COUNT(*) AS cnt FROM events WHERE kind <> 'cost' AND (tool IS NULL OR tool <> 'ctx_stats') GROUP BY kind`,
      )
      .all();
    for (const r of kindRows) {
      kinds[String(r.kind)] = Number(r.cnt || 0);
    }
  }

  const meta = hasEvents
    ? raw
        .prepare(
          `SELECT COUNT(DISTINCT session_id) AS sessions, COUNT(DISTINCT agent) AS agents, ` +
            `COUNT(DISTINCT created_at / ${MS_PER_DAY}) AS days, ` +
            `COALESCE(MAX(created_at), 0) AS last_at, COALESCE(MIN(created_at), 0) AS first_at ` +
            `FROM events WHERE ${CALLS_WHERE}`,
        )
        .get() || {}
    : {};

  const worktreeRow = hasEvents
    ? raw.prepare(`SELECT worktree FROM events WHERE worktree IS NOT NULL AND worktree <> '' ORDER BY seq DESC LIMIT 1`).get()
    : null;
  const srcWorktreeRow =
    !worktreeRow && hasSources
      ? raw.prepare(`SELECT worktree FROM sources WHERE worktree IS NOT NULL AND worktree <> '' ORDER BY id DESC LIMIT 1`).get()
      : null;
  const worktree = String(worktreeRow?.worktree || srcWorktreeRow?.worktree || '');

  const srcSummary = hasSources
    ? raw
        .prepare(
          `SELECT COUNT(*) AS n, COALESCE(SUM(chunk_count), 0) AS chunks, COALESCE(SUM(bytes_total), 0) AS bytes, ` +
            `COALESCE(MAX(created_ts), 0) AS last_ts FROM sources`,
        )
        .get() || {}
    : {};

  const runsRow = hasSources
    ? raw
        .prepare(
          `SELECT COUNT(*) AS n, COALESCE(MAX(created_ts), 0) AS last_ts FROM sources WHERE substr(label, 1, ?) = ?`,
        )
        .get(RUN_LABEL_PREFIX.length, RUN_LABEL_PREFIX) || {}
    : {};

  const replacedRow = hasEvents
    ? raw
        .prepare(`SELECT COUNT(*) AS n FROM events WHERE ${CALLS_WHERE} AND ${HOST_WHERE} AND returned_bytes < sandbox_bytes`)
        .get() || {}
    : {};

  const topOutputs = hasEvents
    ? raw
        .prepare(
          `SELECT tool, agent, sandbox_bytes AS produced, returned_bytes AS returned, created_at, path, key ` +
            `FROM events WHERE ${CALLS_WHERE} AND sandbox_bytes > 0 ORDER BY sandbox_bytes DESC, seq ASC LIMIT 8`,
        )
        .all()
        .map((r) => {
          const produced = Number(r.produced || 0);
          const returned = Number(r.returned || 0);
          const saved = Math.max(0, produced - returned);
          return {
            projectKey,
            tool: toolDisplayName(r.tool),
            rawTool: String(r.tool || ''),
            agent: String(r.agent || 'unknown'),
            produced,
            returned,
            saved,
            reductionPct: calcPct(saved, produced),
            createdAt: Number(r.created_at || 0),
            detail: r.path || r.key || '',
          };
        })
    : [];

  const recentEvents = hasEvents
    ? raw
        .prepare(
          `SELECT seq, session_id, agent, kind, tool, key, path, ok, bytes, sandbox_bytes, returned_bytes, created_at ` +
            `FROM events WHERE kind <> 'cost' ORDER BY seq DESC LIMIT 25`,
        )
        .all()
        .map((r) => ({
          seq: Number(r.seq || 0),
          projectKey,
          sessionId: String(r.session_id || ''),
          agent: String(r.agent || 'unknown'),
          kind: String(r.kind || ''),
          tool: r.tool ? String(r.tool) : '',
          key: r.key ? String(r.key) : '',
          path: r.path ? String(r.path) : '',
          ok: r.ok == null ? null : Number(r.ok) === 1,
          bytes: Number(r.bytes || 0),
          produced: Number(r.sandbox_bytes || 0),
          returned: Number(r.returned_bytes || 0),
          createdAt: Number(r.created_at || 0),
        }))
    : [];

  const sourcesList = hasSources
    ? raw
        .prepare(
          `SELECT id, session_id, agent, kind, label, bytes_total, chunk_count, created_ts, created_at, accessed_ts ` +
            `FROM sources ORDER BY accessed_ts DESC, id DESC LIMIT 100`,
        )
        .all()
        .map((r) => ({
          id: Number(r.id),
          projectKey,
          worktree,
          sessionId: String(r.session_id || ''),
          agent: String(r.agent || 'unknown'),
          kind: String(r.kind || 'content'),
          label: String(r.label || ''),
          bytesTotal: Number(r.bytes_total || 0),
          chunkCount: Number(r.chunk_count || 0),
          createdTs: Number(r.created_ts || 0),
          createdAt: String(r.created_at || ''),
          accessedTs: Number(r.accessed_ts || 0),
        }))
    : [];

  const lastActivityMs = Math.max(
    Number(meta.last_at || 0),
    Number(srcSummary.last_ts || 0),
    Number(runsRow.last_ts || 0),
    Math.round(fileMtimeSafe(dbPath)),
  );

  // Daily event & run aggregates for 7-day window calculation later
  const dailyEvents = hasEvents
    ? raw
        .prepare(
          `SELECT created_at / ${MS_PER_DAY} AS day, tool, COUNT(*) AS calls, ` +
            `COALESCE(SUM(sandbox_bytes), 0) AS produced, COALESCE(SUM(returned_bytes), 0) AS returned ` +
            `FROM events WHERE ${CALLS_WHERE} GROUP BY day, tool`,
        )
        .all()
        .map((r) => ({
          day: Number(r.day),
          tool: String(r.tool || ''),
          calls: Number(r.calls || 0),
          produced: Number(r.produced || 0),
          returned: Number(r.returned || 0),
        }))
    : [];

  const dailyRuns = hasSources
    ? raw
        .prepare(
          `SELECT created_ts / ${MS_PER_DAY} AS day, COUNT(*) AS calls, ` +
            `COALESCE(SUM(MAX(0, bytes_total - ${OUTPUT_CAP})), 0) AS saved ` +
            `FROM sources WHERE substr(label, 1, ?) = ? GROUP BY day`,
        )
        .all(RUN_LABEL_PREFIX.length, RUN_LABEL_PREFIX)
        .map((r) => ({
          day: Number(r.day),
          calls: Number(r.calls || 0),
          saved: Number(r.saved || 0),
        }))
    : [];

  const pageCount = Number((raw.prepare('PRAGMA page_count').get() || {}).page_count || 0);
  const pageSize = Number((raw.prepare('PRAGMA page_size').get() || {}).page_size || 0);
  const userVersion = Number((raw.prepare('PRAGMA user_version').get() || {}).user_version || 0);
  const dbBytes = pageCount * pageSize || fileSizeSafe(dbPath);
  const walBytes = fileSizeSafe(`${dbPath}-wal`);
  const shmBytes = fileSizeSafe(`${dbPath}-shm`);
  const owners = countLiveOwners(projectDir);

  return {
    projectKey,
    projectDir,
    dbPath,
    worktree,
    userVersion,
    dbBytes,
    walBytes,
    shmBytes,
    owners,
    groups,
    rawTools,
    kinds,
    sessionsCount: Number(meta.sessions || 0),
    agentsCount: Number(meta.agents || 0),
    activeDays: Number(meta.days || 0),
    lastActivityMs,
    lastCallMs: Math.max(Number(meta.last_at || 0), Number(runsRow.last_ts || 0)),
    sourcesSummary: {
      count: Number(srcSummary.n || 0),
      chunks: Number(srcSummary.chunks || 0),
      bytes: Number(srcSummary.bytes || 0),
    },
    redirected: Number(runsRow.n || 0),
    replaced: Number(replacedRow.n || 0),
    topOutputs,
    recentEvents,
    sourcesList,
    dailyEvents,
    dailyRuns,
  };
}

function summarizeGroups(groups) {
  let calls = 0;
  let produced = 0;
  let returned = 0;
  let saved = 0;
  for (const g of groups) {
    calls += g.calls;
    produced += g.produced;
    returned += g.returned;
    saved += g.saved;
  }
  return { calls, produced, returned, saved, reductionPct: calcPct(saved, produced) };
}

function buildToolRows(rawTools) {
  const byTool = new Map();
  for (const t of rawTools) {
    const prev = byTool.get(t.name) || { name: t.name, calls: 0, produced: 0, returned: 0 };
    prev.calls += t.calls;
    prev.produced += t.produced;
    prev.returned += t.returned;
    byTool.set(t.name, prev);
  }

  const allRaw = [...byTool.values()]
    .map((t) => {
      const saved = Math.max(0, t.produced - t.returned);
      return {
        name: toolDisplayName(t.name),
        rawName: t.name,
        calls: t.calls,
        produced: t.produced,
        returned: t.returned,
        saved,
        reductionPct: calcPct(saved, t.produced),
      };
    })
    .sort((a, b) => b.saved - a.saved || b.produced - a.produced || a.name.localeCompare(b.name));

  // Combined view matching ctx_stats (ctx_index + ctx_search netted together)
  const idxRows = [...byTool.values()].filter((t) => INDEX_TOOLS.has(t.name));
  const combinedList = [];
  if (idxRows.length > 1) {
    const sumIdx = idxRows.reduce(
      (acc, r) => ({
        calls: acc.calls + r.calls,
        produced: acc.produced + r.produced,
        returned: acc.returned + r.returned,
      }),
      { calls: 0, produced: 0, returned: 0 },
    );
    const saved = Math.max(0, sumIdx.produced - sumIdx.returned);
    combinedList.push({
      name: 'ctx_index + search',
      rawName: 'ctx_index+ctx_search',
      calls: sumIdx.calls,
      produced: sumIdx.produced,
      returned: sumIdx.returned,
      saved,
      reductionPct: calcPct(saved, sumIdx.produced),
    });
    for (const t of byTool.values()) {
      if (INDEX_TOOLS.has(t.name)) continue;
      const saved = Math.max(0, t.produced - t.returned);
      combinedList.push({
        name: toolDisplayName(t.name),
        rawName: t.name,
        calls: t.calls,
        produced: t.produced,
        returned: t.returned,
        saved,
        reductionPct: calcPct(saved, t.produced),
      });
    }
  } else {
    combinedList.push(...allRaw);
  }
  combinedList.sort((a, b) => b.saved - a.saved || b.produced - a.produced || a.name.localeCompare(b.name));

  return { grouped: combinedList, raw: allRaw };
}

function buildWeekSeries(dailyEvents, dailyRuns, lastCallMs) {
  const anchorMs = lastCallMs > 0 ? lastCallMs : Date.now();
  const lastDay = Math.floor(anchorMs / MS_PER_DAY);
  const firstDay = lastDay - STATS_DAYS + 1;

  const days = Array.from({ length: STATS_DAYS }, (_, idx) => {
    const day = firstDay + idx;
    const date = formatYmd(day);
    return {
      day,
      date,
      label: date.slice(5),
      calls: 0,
      totalSaved: 0,
      ways: { sandbox: 0, index: 0, redirect: 0, replace: 0 },
    };
  });

  const netMap = new Map();
  for (const row of dailyEvents) {
    const idx = row.day - firstDay;
    if (idx < 0 || idx >= STATS_DAYS) continue;
    days[idx].calls += row.calls;
    const way = wayOf(row.tool);
    const k = `${row.day}:${way}`;
    netMap.set(k, (netMap.get(k) || 0) + row.produced - row.returned);
  }

  for (const d of days) {
    for (const way of ['sandbox', 'index', 'replace']) {
      d.ways[way] = Math.max(0, netMap.get(`${d.day}:${way}`) || 0);
    }
  }

  for (const row of dailyRuns) {
    const idx = row.day - firstDay;
    if (idx < 0 || idx >= STATS_DAYS) continue;
    days[idx].calls += row.calls;
    days[idx].ways.redirect += row.saved;
  }

  for (const d of days) {
    d.totalSaved = d.ways.sandbox + d.ways.index + d.ways.redirect + d.ways.replace;
  }

  return days;
}

function buildAgentBreakdown(groups) {
  const hostMap = new Map();
  const subMap = new Map();
  for (const g of groups) {
    const h = hostMap.get(g.agent) || { name: g.agent, calls: 0, produced: 0, returned: 0, saved: 0 };
    h.calls += g.calls;
    h.produced += g.produced;
    h.returned += g.returned;
    h.saved += g.saved;
    hostMap.set(g.agent, h);

    if (g.subagent) {
      const sk = `${g.agent}::${g.subagent}`;
      const s = subMap.get(sk) || { host: g.agent, name: g.subagent, calls: 0, produced: 0, returned: 0, saved: 0 };
      s.calls += g.calls;
      s.produced += g.produced;
      s.returned += g.returned;
      s.saved += g.saved;
      subMap.set(sk, s);
    }
  }

  return [...hostMap.values()]
    .map((h) => ({
      ...h,
      reductionPct: calcPct(h.saved, h.produced),
      subagents: [...subMap.values()]
        .filter((s) => s.host === h.name)
        .map((s) => ({
          name: s.name,
          calls: s.calls,
          produced: s.produced,
          returned: s.returned,
          saved: s.saved,
          reductionPct: calcPct(s.saved, s.produced),
        }))
        .sort((a, b) => b.saved - a.saved || a.name.localeCompare(b.name)),
    }))
    .sort((a, b) => b.saved - a.saved || b.produced - a.produced || a.name.localeCompare(b.name));
}

async function discoverProjects() {
  const dataRoot = getDataRoot();
  const projectsRoot = path.join(dataRoot, 'projects');
  if (!fs.existsSync(projectsRoot)) return [];

  let dirs = [];
  try {
    dirs = fs.readdirSync(projectsRoot, { withFileTypes: true }).filter((d) => d.isDirectory());
  } catch {
    return [];
  }

  const results = [];
  for (const d of dirs) {
    const projectKey = d.name;
    const projectDir = path.join(projectsRoot, projectKey);
    const dbPath = path.join(projectDir, 'context.db');
    if (!fs.existsSync(dbPath)) continue;

    let raw = null;
    try {
      raw = await openReadOnlyDb(dbPath);
      raw.exec('BEGIN DEFERRED');
      try {
        const facts = readSingleProjectFacts(raw, projectKey, projectDir, dbPath);
        raw.exec('COMMIT');
        results.push(facts);
      } catch (err) {
        try {
          if (raw.isTransaction) raw.exec('ROLLBACK');
        } catch {}
        throw err;
      }
    } catch (err) {
      results.push({
        projectKey,
        projectDir,
        dbPath,
        worktree: '',
        error: err?.message || String(err),
        userVersion: 0,
        dbBytes: fileSizeSafe(dbPath),
        walBytes: fileSizeSafe(`${dbPath}-wal`),
        shmBytes: fileSizeSafe(`${dbPath}-shm`),
        owners: countLiveOwners(projectDir),
        groups: [],
        rawTools: [],
        kinds: {},
        sessionsCount: 0,
        agentsCount: 0,
        activeDays: 0,
        lastActivityMs: Math.round(fileMtimeSafe(dbPath)),
        lastCallMs: 0,
        sourcesSummary: { count: 0, chunks: 0, bytes: 0 },
        redirected: 0,
        replaced: 0,
        topOutputs: [],
        recentEvents: [],
        sourcesList: [],
        dailyEvents: [],
        dailyRuns: [],
      });
    } finally {
      if (raw) {
        try {
          raw.close();
        } catch {}
      }
    }
  }

  results.sort((a, b) => b.lastActivityMs - a.lastActivityMs || a.projectKey.localeCompare(b.projectKey));
  return results;
}

function aggregateFacts(list) {
  const groups = list.flatMap((p) => p.groups);
  const totals = summarizeGroups(groups);
  const rawTools = list.flatMap((p) => p.rawTools);
  const toolStats = buildToolRows(rawTools);

  const kinds = { index: 0, edit: 0, toolerr: 0, decision: 0, cmd: 0, prompt: 0 };
  for (const p of list) {
    for (const [k, v] of Object.entries(p.kinds || {})) {
      kinds[k] = (kinds[k] || 0) + Number(v || 0);
    }
  }

  const lastCallMs = Math.max(0, ...list.map((p) => p.lastCallMs || 0));
  const dailyEvents = list.flatMap((p) => p.dailyEvents || []);
  const dailyRuns = list.flatMap((p) => p.dailyRuns || []);
  const week = buildWeekSeries(dailyEvents, dailyRuns, lastCallMs);

  const topOutputs = list
    .flatMap((p) => p.topOutputs || [])
    .sort((a, b) => b.produced - a.produced || b.saved - a.saved)
    .slice(0, 8);

  const recentEvents = list
    .flatMap((p) => p.recentEvents || [])
    .sort((a, b) => b.createdAt - a.createdAt || b.seq - a.seq)
    .slice(0, 30);

  const sourcesList = list
    .flatMap((p) => p.sourcesList || [])
    .sort((a, b) => b.accessedTs - a.accessedTs || b.id - a.id)
    .slice(0, 120);

  const agents = buildAgentBreakdown(groups);

  const sessions = new Set(groups.map((g) => `${g.projectKey}:${g.session}`)).size;
  const agentNames = new Set(groups.map((g) => g.agent));
  const activeDaySet = new Set(dailyEvents.map((e) => e.day));

  const sourcesCount = list.reduce((a, p) => a + (p.sourcesSummary?.count || 0), 0);
  const chunksCount = list.reduce((a, p) => a + (p.sourcesSummary?.chunks || 0), 0);
  const sourcesBytes = list.reduce((a, p) => a + (p.sourcesSummary?.bytes || 0), 0);
  const dbBytes = list.reduce((a, p) => a + (p.dbBytes || 0), 0);
  const walBytes = list.reduce((a, p) => a + (p.walBytes || 0), 0);
  const redirected = list.reduce((a, p) => a + (p.redirected || 0), 0);
  const replaced = list.reduce((a, p) => a + (p.replaced || 0), 0);
  const liveOwners = list.reduce((a, p) => a + (p.owners?.liveCount || 0), 0);

  const searchCalls = toolStats.raw.find((t) => t.rawName === 'ctx_search')?.calls || 0;
  const estTokensSaved = Math.round(totals.saved / BYTES_PER_TOKEN);
  const windowSharePct = Number(((totals.saved / BYTES_PER_TOKEN / WINDOW_TOKENS) * 100).toFixed(2));

  return {
    summary: {
      calls: totals.calls,
      produced: totals.produced,
      returned: totals.returned,
      saved: totals.saved,
      reductionPct: totals.reductionPct,
      estTokensSaved,
      windowSharePct,
      sessions,
      agents: agentNames.size,
      activeDays: activeDaySet.size,
      dbBytes,
      walBytes,
      sourcesCount,
      chunksCount,
      sourcesBytes,
      searchCalls,
      redirected,
      replaced,
      liveOwners,
    },
    week,
    tools: toolStats.grouped,
    rawTools: toolStats.raw,
    topOutputs,
    agents,
    journal: {
      counts: kinds,
      recentEvents,
    },
    sources: sourcesList,
  };
}

async function buildDashboardPayload(requestedKey) {
  const dataRoot = getDataRoot();
  const projects = await discoverProjects();

  const projectOptions = projects.map((p) => {
    const t = summarizeGroups(p.groups);
    const name = p.worktree ? path.basename(p.worktree) || p.worktree : p.projectKey;
    return {
      projectKey: p.projectKey,
      name,
      worktree: p.worktree || p.projectDir,
      dbPath: p.dbPath,
      dbBytes: p.dbBytes,
      walBytes: p.walBytes,
      calls: t.calls,
      produced: t.produced,
      returned: t.returned,
      saved: t.saved,
      reductionPct: t.reductionPct,
      sourcesCount: p.sourcesSummary.count,
      liveOwners: p.owners.liveCount,
      lastActivityMs: p.lastActivityMs,
      error: p.error || null,
    };
  });

  let selectedKey = requestedKey || '';
  if (selectedKey !== '__all__' && !projects.some((p) => p.projectKey === selectedKey)) {
    selectedKey = projects.length > 0 ? projects[0].projectKey : '__all__';
  }

  const targetList =
    selectedKey === '__all__'
      ? projects
      : projects.filter((p) => p.projectKey === selectedKey);

  const data = aggregateFacts(targetList);
  const selectedMeta =
    selectedKey === '__all__'
      ? {
          projectKey: '__all__',
          name: 'All Projects',
          worktree: dataRoot,
          projectCount: projects.length,
        }
      : projectOptions.find((o) => o.projectKey === selectedKey) || null;

  return {
    ok: true,
    generatedAt: Date.now(),
    nodeVersion: process.version,
    dataRoot,
    selectedKey,
    selectedMeta,
    projects: projectOptions,
    ...data,
  };
}

function buildFtsMatch(query) {
  const words = String(query || '')
    .trim()
    .split(/[\s\u0000]+/)
    .filter(Boolean)
    .map((w) => `"${w.replace(/"/g, '""')}"*`);
  return words.join(' ');
}

async function searchIndex({ projectKey, query, limit = 15 }) {
  const q = String(query || '').trim();
  if (!q) {
    return { ok: true, query: '', hits: [], total: 0 };
  }
  const maxRows = Math.max(1, Math.min(50, Number(limit) || 15));
  const projects = await discoverProjects();
  const targets =
    !projectKey || projectKey === '__all__'
      ? projects
      : projects.filter((p) => p.projectKey === projectKey);

  const matchExpr = buildFtsMatch(q);
  const hits = [];

  for (const p of targets) {
    if (!fs.existsSync(p.dbPath)) continue;
    let raw = null;
    try {
      raw = await openReadOnlyDb(p.dbPath);
      if (!hasTable(raw, 'chunks') || !hasTable(raw, 'sources')) continue;

      const hasTitle = hasColumn(raw, 'chunks', 'title');
      let rows = [];
      if (matchExpr) {
        try {
          const titleSel = hasTitle ? 'c.title AS title' : "'' AS title";
          const bodyColIdx = 5; // source_id(0), session_id(1), worktree(2), agent(3), ord(4), body(5)
          rows = raw
            .prepare(
              `SELECT c.source_id, c.ord, ${titleSel}, ` +
                `snippet(chunks, ${bodyColIdx}, '[[', ']]', ' … ', 28) AS snip, ` +
                `bm25(chunks) AS rank, s.label, s.kind, s.created_at ` +
                `FROM chunks c JOIN sources s ON s.id = c.source_id ` +
                `WHERE chunks MATCH ? ORDER BY rank LIMIT ?`,
            )
            .all(matchExpr, maxRows);
        } catch {
          rows = [];
        }
      }

      // Fallback LIKE search for non-tokenized substrings / CJK partials
      if (rows.length === 0) {
        const titleSel = hasTitle ? 'c.title AS title' : "'' AS title";
        rows = raw
          .prepare(
            `SELECT c.source_id, c.ord, ${titleSel}, substr(c.body, 1, 280) AS snip, 0 AS rank, ` +
              `s.label, s.kind, s.created_at ` +
              `FROM chunks c JOIN sources s ON s.id = c.source_id ` +
              `WHERE instr(lower(c.body), lower(?)) > 0 OR instr(lower(s.label), lower(?)) > 0 ` +
              `LIMIT ?`,
          )
          .all(q, q, maxRows);
      }

      for (const r of rows) {
        hits.push({
          projectKey: p.projectKey,
          projectName: p.worktree ? path.basename(p.worktree) : p.projectKey,
          sourceId: Number(r.source_id),
          ord: Number(r.ord || 0),
          title: String(r.title || ''),
          snippet: String(r.snip || ''),
          rank: Number(r.rank || 0),
          label: String(r.label || ''),
          kind: String(r.kind || 'content'),
          createdAt: String(r.created_at || ''),
        });
      }
    } catch {
      // Skip unreadable DB
    } finally {
      if (raw) {
        try {
          raw.close();
        } catch {}
      }
    }
  }

  hits.sort((a, b) => a.rank - b.rank);
  const sliced = hits.slice(0, maxRows);
  return { ok: true, query: q, hits: sliced, total: hits.length };
}

async function runDoctorCheck() {
  const dataRoot = getDataRoot();
  const geminiDir = getGeminiConfigDir();
  const checks = [];

  // 1. Node & node:sqlite
  let sqliteOk = false;
  let sqliteMsg = '';
  try {
    await getSqlite();
    sqliteOk = true;
    sqliteMsg = `Node ${process.version}, node:sqlite ready`;
  } catch (err) {
    sqliteMsg = err?.message || String(err);
  }
  checks.push({
    id: 'runtime',
    status: sqliteOk ? 'ok' : 'error',
    title: 'Node.js & SQLite',
    detail: sqliteMsg,
  });

  // 2. Data root
  const dataExists = fs.existsSync(dataRoot);
  checks.push({
    id: 'data_root',
    status: dataExists ? 'ok' : 'warn',
    title: 'Data Directory',
    detail: dataExists ? dataRoot : `Not found yet: ${dataRoot}`,
  });

  // 3. Antigravity global mcp_config.json
  const mcpPath = path.join(geminiDir, 'mcp_config.json');
  let mcpStatus = 'warn';
  let mcpDetail = `Not found: ${mcpPath}`;
  if (fs.existsSync(mcpPath)) {
    try {
      const cfg = JSON.parse(fs.readFileSync(mcpPath, 'utf8'));
      const entry = cfg?.mcpServers?.['context-mode'];
      if (!entry) {
        mcpStatus = 'warn';
        mcpDetail = 'context-mode not listed in ~/.gemini/config/mcp_config.json';
      } else if (entry.disabled === true) {
        mcpStatus = 'warn';
        mcpDetail = 'context-mode entry is currently disabled in mcp_config.json';
      } else {
        const scriptArg = Array.isArray(entry.args) ? entry.args[0] : '';
        const scriptExists = scriptArg ? fs.existsSync(scriptArg) : true;
        mcpStatus = scriptExists ? 'ok' : 'error';
        mcpDetail = scriptExists
          ? `Configured (${entry.command} ${(entry.args || []).join(' ')})`
          : `Configured script missing: ${scriptArg}`;
      }
    } catch (err) {
      mcpStatus = 'error';
      mcpDetail = `Failed to parse mcp_config.json: ${err?.message || err}`;
    }
  }
  checks.push({
    id: 'mcp_config',
    status: mcpStatus,
    title: 'Antigravity MCP Config',
    detail: mcpDetail,
  });

  // 4. Global Skills check
  const skillsDir = path.join(geminiDir, 'skills');
  const hasStatsSkill = fs.existsSync(path.join(skillsDir, 'ctx-stats', 'SKILL.md'));
  const hasDoctorSkill = fs.existsSync(path.join(skillsDir, 'ctx-doctor', 'SKILL.md'));
  checks.push({
    id: 'skills',
    status: hasStatsSkill && hasDoctorSkill ? 'ok' : hasStatsSkill || hasDoctorSkill ? 'warn' : 'info',
    title: 'Global Skills',
    detail: `ctx-stats: ${hasStatsSkill ? 'installed' : 'missing'} · ctx-doctor: ${hasDoctorSkill ? 'installed' : 'missing'}`,
  });

  // 5. Plugin install check
  const installedPluginDir = path.join(geminiDir, 'plugins', 'context-mode-app');
  const isInstalledGlobally = fs.existsSync(path.join(installedPluginDir, 'plugin.json'));
  checks.push({
    id: 'plugin_install',
    status: isInstalledGlobally ? 'ok' : 'info',
    title: 'AGY App Plugin',
    detail: isInstalledGlobally
      ? `Installed at ${installedPluginDir}`
      : `Not yet copied to ${installedPluginDir} (run install.ps1)`,
  });

  // 6. Per-project DB integrity check
  const projects = await discoverProjects();
  const dbHealth = [];
  for (const p of projects) {
    let quickCheck = 'error';
    let integrityOk = false;
    let errMsg = p.error || '';
    if (!errMsg && fs.existsSync(p.dbPath)) {
      let raw = null;
      try {
        raw = await openReadOnlyDb(p.dbPath);
        const r = raw.prepare('PRAGMA quick_check').get();
        quickCheck = String(r?.quick_check || 'unknown');
        integrityOk = quickCheck === 'ok';
      } catch (err) {
        errMsg = err?.message || String(err);
      } finally {
        if (raw) {
          try {
            raw.close();
          } catch {}
        }
      }
    }
    dbHealth.push({
      projectKey: p.projectKey,
      worktree: p.worktree || p.projectDir,
      dbBytes: p.dbBytes,
      walBytes: p.walBytes,
      userVersion: p.userVersion,
      liveOwners: p.owners.liveCount,
      quickCheck: integrityOk ? 'ok' : errMsg || quickCheck,
      ok: integrityOk,
    });
  }

  checks.push({
    id: 'databases',
    status: dbHealth.length === 0 ? 'warn' : dbHealth.every((d) => d.ok) ? 'ok' : 'error',
    title: 'SQLite Databases',
    detail:
      dbHealth.length === 0
        ? 'No project databases found yet'
        : `${dbHealth.filter((d) => d.ok).length}/${dbHealth.length} healthy`,
  });

  // 7. Latest saved doctor report in ~/.context-mode/reports
  const reportsDir = path.join(dataRoot, 'reports');
  let latestReport = null;
  if (fs.existsSync(reportsDir)) {
    try {
      const files = fs
        .readdirSync(reportsDir)
        .filter((f) => f.endsWith('.md'))
        .sort()
        .reverse();
      if (files.length > 0) {
        const full = path.join(reportsDir, files[0]);
        const content = fs.readFileSync(full, 'utf8');
        latestReport = {
          name: files[0],
          path: full,
          preview: content.slice(0, 4000),
          totalReports: files.length,
        };
      }
    } catch {}
  }

  return {
    ok: true,
    checkedAt: Date.now(),
    checks,
    databases: dbHealth,
    latestReport,
  };
}

function deleteChunksClean(raw, scope) {
  const hasTri = hasTable(raw, 'chunks_tri');
  const hasLineUnits = hasTable(raw, 'line_units');
  const hasChunks = hasTable(raw, 'chunks');
  const hasUnitSpan = hasColumn(raw, 'sources', 'unit_lo');

  if (scope === 'all') {
    if (hasTri) raw.exec("INSERT INTO chunks_tri(chunks_tri) VALUES ('delete-all')");
    if (hasLineUnits) raw.exec('DELETE FROM line_units');
    if (hasUnitSpan) raw.exec('UPDATE sources SET unit_lo = NULL, unit_hi = NULL WHERE unit_lo IS NOT NULL');
    if (!hasChunks) return 0;
    return Number(raw.prepare('DELETE FROM chunks').run().changes || 0);
  }

  const sourceId = Number(scope.sourceId);
  if (hasTri && hasChunks) {
    raw
      .prepare(
        "INSERT INTO chunks_tri(chunks_tri, rowid, body, title) SELECT 'delete', rowid, body, title FROM chunks WHERE source_id = ?",
      )
      .run(sourceId);
  }
  if (hasLineUnits) {
    raw.prepare('DELETE FROM line_units WHERE source_id = ?').run(sourceId);
  }
  if (hasUnitSpan) {
    raw.prepare('UPDATE sources SET unit_lo = NULL, unit_hi = NULL WHERE id = ?').run(sourceId);
  }
  if (!hasChunks) return 0;
  return Number(raw.prepare('DELETE FROM chunks WHERE source_id = ?').run(sourceId).changes || 0);
}

async function purgeProjectData({ projectKey, scope, sourceId }) {
  if (!projectKey || projectKey === '__all__') {
    throw new Error('Please select a specific project before purging data.');
  }
  const dataRoot = getDataRoot();
  const dbPath = path.join(dataRoot, 'projects', projectKey, 'context.db');
  if (!fs.existsSync(dbPath)) {
    throw new Error(`Project database not found: ${projectKey}`);
  }

  const raw = await openWritableDb(dbPath);
  let deletedRows = 0;
  try {
    raw.exec('BEGIN IMMEDIATE');
    try {
      if (scope === 'source') {
        const sid = Number(sourceId);
        if (!Number.isInteger(sid) || sid <= 0) {
          throw new Error('Invalid sourceId');
        }
        const chunkDel = deleteChunksClean(raw, { sourceId: sid });
        const srcDel = Number(raw.prepare('DELETE FROM sources WHERE id = ?').run(sid).changes || 0);
        deletedRows = chunkDel + srcDel;
      } else if (scope === 'sources_all') {
        const chunkDel = deleteChunksClean(raw, 'all');
        const srcDel = Number(raw.prepare('DELETE FROM sources').run().changes || 0);
        deletedRows = chunkDel + srcDel;
      } else if (scope === 'project') {
        const chunkDel = deleteChunksClean(raw, 'all');
        const evDel = Number(raw.prepare('DELETE FROM events').run().changes || 0);
        const srcDel = Number(raw.prepare('DELETE FROM sources').run().changes || 0);
        deletedRows = chunkDel + evDel + srcDel;
      } else {
        throw new Error(`Unsupported purge scope: ${scope}`);
      }
      raw.exec('COMMIT');
    } catch (err) {
      try {
        if (raw.isTransaction) raw.exec('ROLLBACK');
      } catch {}
      throw err;
    }
    try {
      raw.exec('PRAGMA wal_checkpoint(PASSIVE)');
    } catch {}
  } finally {
    try {
      raw.close();
    } catch {}
  }

  const dashboard = await buildDashboardPayload(projectKey);
  return {
    ok: true,
    scope,
    deletedRows,
    dashboard,
  };
}

function formatBytesText(n) {
  if (n < 1024) return `${Math.round(n)} B`;
  const units = ['KB', 'MB', 'GB', 'TB'];
  let v = n / 1024;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i += 1;
  }
  return `${v.toFixed(1)} ${units[i]}`;
}

function summarizeDashboardText(dash) {
  const s = dash.summary;
  const label = dash.selectedMeta?.name || dash.selectedKey;
  if (s.calls === 0) {
    return `Context Mode Panel (${label}): no recorded tool calls yet. Data directory: ${dash.dataRoot}`;
  }
  return (
    `Context Mode Panel (${label})\n` +
    `Calls: ${s.calls} · Made: ${formatBytesText(s.produced)} → Sent: ${formatBytesText(s.returned)}\n` +
    `Kept out: ${formatBytesText(s.saved)} (${s.reductionPct}%, ~${s.estTokensSaved.toLocaleString('en-US')} tokens)\n` +
    `Indexed sources: ${s.sourcesCount} (${s.chunksCount} chunks, ${formatBytesText(s.sourcesBytes)})`
  );
}

const TOOLS = [
  {
    name: 'open_panel',
    title: 'Context Mode',
    description:
      'Open the interactive Context Mode dashboard panel to inspect token/byte savings, 7-day trends, tool breakdowns, live FTS5 index search, diagnostics, and index management.',
    inputSchema: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
    _meta: {
      ui: {
        resourceUri: APP_URI,
      },
      'com.google.antigravity/ui': {
        entrypoints: [
          { type: 'global', title: 'Context Mode' },
          { type: 'aux_pane', title: 'Context Mode' },
        ],
      },
    },
  },
  {
    name: 'app_get_dashboard',
    title: 'Get Context Mode Dashboard Data',
    description: 'App-only tool: read project list, savings metrics, 7-day trend, tool breakdown, journal, and indexed sources.',
    inputSchema: {
      type: 'object',
      properties: {
        projectKey: {
          type: 'string',
          description: 'Selected project key or "__all__".',
        },
      },
      additionalProperties: false,
    },
    _meta: {
      ui: {
        visibility: ['app'],
      },
    },
  },
  {
    name: 'app_search_index',
    title: 'Search Context Mode Index',
    description: 'App-only tool: run live FTS5 full-text search across indexed Context Mode chunks.',
    inputSchema: {
      type: 'object',
      properties: {
        projectKey: { type: 'string' },
        query: { type: 'string' },
        limit: { type: 'integer' },
      },
      required: ['query'],
      additionalProperties: false,
    },
    _meta: {
      ui: {
        visibility: ['app'],
      },
    },
  },
  {
    name: 'app_get_doctor',
    title: 'Run Context Mode Diagnostics',
    description: 'App-only tool: inspect runtime, Antigravity MCP config, skills, SQLite health, and saved doctor reports.',
    inputSchema: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
    _meta: {
      ui: {
        visibility: ['app'],
      },
    },
  },
  {
    name: 'app_purge_data',
    title: 'Purge Context Mode Project Data',
    description: 'App-only tool: delete a single indexed source, all indexed sources, or reset a project database safely.',
    inputSchema: {
      type: 'object',
      properties: {
        projectKey: { type: 'string' },
        scope: {
          type: 'string',
          enum: ['source', 'sources_all', 'project'],
        },
        sourceId: { type: 'integer' },
      },
      required: ['projectKey', 'scope'],
      additionalProperties: false,
    },
    _meta: {
      ui: {
        visibility: ['app'],
      },
    },
  },
];

async function handleToolCall(name, args = {}) {
  try {
    if (name === 'open_panel') {
      const dash = await buildDashboardPayload(args?.projectKey);
      return {
        content: [{ type: 'text', text: summarizeDashboardText(dash) }],
        structuredContent: dash,
      };
    }

    if (name === 'app_get_dashboard') {
      const dash = await buildDashboardPayload(args?.projectKey);
      return {
        content: [{ type: 'text', text: JSON.stringify(dash) }],
        structuredContent: dash,
      };
    }

    if (name === 'app_search_index') {
      const res = await searchIndex({
        projectKey: args?.projectKey,
        query: args?.query,
        limit: args?.limit,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(res) }],
        structuredContent: res,
      };
    }

    if (name === 'app_get_doctor') {
      const res = await runDoctorCheck();
      return {
        content: [{ type: 'text', text: JSON.stringify(res) }],
        structuredContent: res,
      };
    }

    if (name === 'app_purge_data') {
      const res = await purgeProjectData({
        projectKey: args?.projectKey,
        scope: args?.scope,
        sourceId: args?.sourceId,
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(res) }],
        structuredContent: res,
      };
    }

    return {
      isError: true,
      content: [{ type: 'text', text: `Unknown tool: ${name}` }],
    };
  } catch (err) {
    const msg = err?.message || String(err);
    return {
      isError: true,
      content: [{ type: 'text', text: msg }],
      structuredContent: { ok: false, error: msg },
    };
  }
}

async function handleRequest(msg) {
  if (!msg || typeof msg !== 'object') return null;
  const hasId = Object.prototype.hasOwnProperty.call(msg, 'id') && msg.id !== undefined;
  const method = String(msg.method || '');

  if (!hasId) return null;
  const id = msg.id;

  if (method === 'initialize') {
    const reqVer = String(msg.params?.protocolVersion || '').trim();
    const protocolVersion = SUPPORTED_VERSIONS.has(reqVer) ? reqVer : '2025-11-25';
    return {
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion,
        capabilities: {
          tools: {},
          resources: {},
        },
        serverInfo: {
          name: 'context-mode-panel',
          version: '1.0.0',
        },
      },
    };
  }

  if (method === 'ping') {
    return { jsonrpc: '2.0', id, result: {} };
  }

  if (method === 'tools/list') {
    return { jsonrpc: '2.0', id, result: { tools: TOOLS } };
  }

  if (method === 'tools/call') {
    const result = await handleToolCall(msg.params?.name, msg.params?.arguments || {});
    return { jsonrpc: '2.0', id, result };
  }

  if (method === 'resources/list') {
    return {
      jsonrpc: '2.0',
      id,
      result: {
        resources: [
          {
            uri: APP_URI,
            name: 'Context Mode Panel',
            description: 'Interactive Context Mode savings dashboard, index search, and diagnostics UI for Antigravity',
            mimeType: APP_MIME,
            _meta: {
              ui: {
                prefersBorder: false,
              },
            },
          },
        ],
      },
    };
  }

  if (method === 'resources/templates/list') {
    return { jsonrpc: '2.0', id, result: { resourceTemplates: [] } };
  }

  if (method === 'resources/read') {
    const uri = msg.params?.uri;
    if (uri !== APP_URI) {
      return {
        jsonrpc: '2.0',
        id,
        error: { code: -32602, message: `Unknown resource URI: ${uri}` },
      };
    }
    const html = fs.readFileSync(APP_HTML_PATH, 'utf8');
    return {
      jsonrpc: '2.0',
      id,
      result: {
        contents: [
          {
            uri: APP_URI,
            mimeType: APP_MIME,
            text: html,
            _meta: {
              ui: {
                prefersBorder: false,
              },
            },
          },
        ],
      },
    };
  }

  if (method === 'prompts/list') {
    return { jsonrpc: '2.0', id, result: { prompts: [] } };
  }

  return {
    jsonrpc: '2.0',
    id,
    error: { code: -32601, message: `Method not found: ${method}` },
  };
}

function send(obj) {
  if (!obj) return;
  try {
    process.stdout.write(`${JSON.stringify(obj)}\n`);
  } catch {}
}

const rl = readline.createInterface({
  input: process.stdin,
  crlfDelay: Infinity,
});

rl.on('line', async (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let parsed;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return;
  }
  const resp = await handleRequest(parsed);
  if (resp) send(resp);
});

process.stdin.on('end', () => process.exit(0));
process.stdout.on('error', () => process.exit(0));
