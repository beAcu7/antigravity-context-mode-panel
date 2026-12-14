import {
  App,
  applyDocumentTheme,
  applyHostStyleVariables,
} from '@modelcontextprotocol/ext-apps';

const I18N = {
  zh: {
    title: 'Context Mode 面板',
    langToggle: 'EN',
    btnRefresh: '刷新',
    allProjects: (n) => `全部项目 (${n})`,
    connecting: '正在连接宿主…',
    connectedLoading: '已连接，正在读取数据…',
    loading: '正在刷新统计数据…',
    refreshed: '统计数据已刷新',
    tabOverview: '总览',
    tabIndex: '索引与检索',
    tabJournal: '会话日志',
    tabDoctor: '环境诊断',
    lblWithout: '未使用 context-mode',
    lblWith: '使用 context-mode',
    kpiCalls: '总调用数',
    kpiSaved: '节省上下文',
    kpiTokens: '预估省 Token',
    kpiDb: '数据库 / 索引',
    weekTitle: '近 7 天节省趋势',
    toolsTitle: '按工具统计',
    toolModeRaw: '展开原始工具',
    toolModeGrouped: '合并视图 (ctx_stats)',
    topTitle: '单次最大压缩排行',
    agentsTitle: '按 Agent 统计',
    searchTitle: '全文检索（FTS5）',
    searchPlaceholder: '输入关键词搜索已索引的内容…',
    btnSearch: '搜索',
    searching: '正在检索…',
    sourcesTitle: '已索引源列表',
    purgeHint: '清理当前项目的索引或重置统计（需二次点击确认）',
    purgeSelectProject: '请先在右上角选择具体项目后再执行清理操作',
    btnPurgeSources: '清空索引源',
    btnPurgeSourcesConfirm: '再次点击确认清空索引',
    btnPurgeProject: '重置项目数据',
    btnPurgeProjectConfirm: '再次点击确认重置全部数据',
    btnDelete: '删除',
    btnDeleteConfirm: '确认删除',
    journalTitle: '会话日志分类统计',
    eventsTitle: '最近记录的事件',
    doctorTitle: '环境与配置自检',
    btnRunDoctor: '重新诊断',
    doctorDbTitle: '项目数据库健康度',
    doctorReportTitle: '最近保存的 Doctor 报告',
    noDataOverview: '尚无工具调用记录。使用 ctx_execute / ctx_index 后这里会实时展示节省效果。',
    noWeekData: '近 7 天暂无节省记录',
    noTools: '暂无工具调用记录',
    noTop: '暂无单次输出记录',
    noAgents: '暂无 Agent 调用记录',
    noSources: '当前没有已索引的源（可通过 ctx_index 写入内容）',
    noEvents: '暂无会话日志事件',
    searchPrompt: '输入关键词即可直接检索 context.db 中的 FTS5 索引片段。',
    searchNoHits: (q) => `未找到与「${q}」匹配的索引片段`,
    searchFound: (n, total) => `显示 ${n} / ${total} 条匹配`,
    heroDesc: (made, sent, saved) => `${made} 压缩为 ${sent} · 节省 ${saved}`,
    windowNote: (tok, pct) => `约节省 ${tok} tokens（按 4 字节/token 估算，约占 200K 上下文窗口的 ${pct}%）`,
    liveOwners: (n) => (n > 0 ? `运行中 (${n} 进程)` : '空闲'),
    sessionsMeta: (s, a, d) => `${s} 会话 · ${a} Agent · ${d} 活跃天`,
    sourcesSub: (n, c) => `${n} 源 · ${c} 分块`,
    hooksPill: (r, p) => `Hooks 拦截 ${r + p} 次`,
    ways: {
      sandbox: '沙箱执行',
      index: '索引 + 检索',
      redirect: 'Hook 重定向',
      replace: 'Hook 截断',
    },
    cols: {
      tool: '工具',
      calls: '调用',
      made: '产出',
      sent: '送入对话',
      saved: '节省',
      pct: '压缩率',
      agent: 'Agent',
      project: '项目',
      schema: '版本',
      size: '大小',
      status: '状态',
    },
    kinds: {
      index: '索引内容',
      edit: '文件编辑',
      toolerr: '记录问题',
      decision: '关键决策',
      cmd: '工具调用',
      prompt: '用户提示',
    },
    purgeDone: (rows) => `清理完成，共移除 ${rows} 条记录`,
    errGeneric: (m) => `操作失败：${m}`,
    initErr: (m) => `面板连接失败：${m}`,
    statusLabels: { ok: '正常', warn: '提醒', error: '异常', info: '信息' },
  },
  en: {
    title: 'Context Mode Panel',
    langToggle: '中',
    btnRefresh: 'Refresh',
    allProjects: (n) => `All Projects (${n})`,
    connecting: 'Connecting to host…',
    connectedLoading: 'Connected, loading stats…',
    loading: 'Refreshing stats…',
    refreshed: 'Dashboard refreshed',
    tabOverview: 'Overview',
    tabIndex: 'Index & Search',
    tabJournal: 'Journal',
    tabDoctor: 'Doctor',
    lblWithout: 'Without context-mode',
    lblWith: 'With context-mode',
    kpiCalls: 'Total Calls',
    kpiSaved: 'Kept Out',
    kpiTokens: 'Est. Tokens Saved',
    kpiDb: 'DB / Index',
    weekTitle: 'Last 7 Days Savings',
    toolsTitle: 'By Tool',
    toolModeRaw: 'Show Raw Tools',
    toolModeGrouped: 'Grouped (ctx_stats)',
    topTitle: 'Largest Single Outputs',
    agentsTitle: 'By Agent',
    searchTitle: 'Full-Text Index Search (FTS5)',
    searchPlaceholder: 'Search indexed chunks by keywords…',
    btnSearch: 'Search',
    searching: 'Searching…',
    sourcesTitle: 'Indexed Sources',
    purgeHint: 'Clean indexed sources or reset project stats (click twice to confirm)',
    purgeSelectProject: 'Select a specific project in the top bar to enable purge actions',
    btnPurgeSources: 'Clear Sources',
    btnPurgeSourcesConfirm: 'Click again to clear sources',
    btnPurgeProject: 'Reset Project DB',
    btnPurgeProjectConfirm: 'Click again to reset project',
    btnDelete: 'Delete',
    btnDeleteConfirm: 'Confirm',
    journalTitle: 'Session Journal Breakdown',
    eventsTitle: 'Recent Journal Events',
    doctorTitle: 'Environment & Config Diagnostics',
    btnRunDoctor: 'Re-check',
    doctorDbTitle: 'Project Database Health',
    doctorReportTitle: 'Latest Saved Doctor Report',
    noDataOverview: 'No tool calls recorded yet. Use ctx_execute or ctx_index to see savings live.',
    noWeekData: 'No savings recorded in the last 7 days',
    noTools: 'No tool calls recorded',
    noTop: 'No large outputs recorded',
    noAgents: 'No agent activity recorded',
    noSources: 'No indexed sources currently stored.',
    noEvents: 'No journal events recorded yet.',
    searchPrompt: 'Enter keywords to search indexed FTS5 chunks directly inside context.db.',
    searchNoHits: (q) => `No indexed chunks matched "${q}"`,
    searchFound: (n, total) => `Showing ${n} of ${total} hits`,
    heroDesc: (made, sent, saved) => `${made} became ${sent} · ${saved} kept out`,
    windowNote: (tok, pct) => `About ${tok} tokens kept out (at 4 bytes/token; ${pct}% of a 200K context window)`,
    liveOwners: (n) => (n > 0 ? `Active (${n} proc)` : 'Idle'),
    sessionsMeta: (s, a, d) => `${s} sessions · ${a} agents · ${d} active days`,
    sourcesSub: (n, c) => `${n} sources · ${c} chunks`,
    hooksPill: (r, p) => `${r + p} hook intercepts`,
    ways: {
      sandbox: 'Sandbox',
      index: 'Index + Search',
      redirect: 'Hook Redirect',
      replace: 'Hook Replace',
    },
    cols: {
      tool: 'Tool',
      calls: 'Calls',
      made: 'Made',
      sent: 'Sent',
      saved: 'Kept Out',
      pct: '%',
      agent: 'Agent',
      project: 'Project',
      schema: 'Schema',
      size: 'Size',
      status: 'Status',
    },
    kinds: {
      index: 'Content indexed',
      edit: 'File edits',
      toolerr: 'Issues kept',
      decision: 'Decisions',
      cmd: 'Other calls',
      prompt: 'Prompts',
    },
    purgeDone: (rows) => `Purged ${rows} row(s) successfully`,
    errGeneric: (m) => `Action failed: ${m}`,
    initErr: (m) => `Panel init failed: ${m}`,
    statusLabels: { ok: 'OK', warn: 'WARN', error: 'ERROR', info: 'INFO' },
  },
};

function detectLang(hint) {
  const raw = String(hint || (typeof navigator !== 'undefined' ? navigator.language : '') || 'en').toLowerCase();
  return raw.startsWith('zh') ? 'zh' : 'en';
}

let lang = detectLang();
let manualLang = false;
let state = null;
let doctorData = null;
let selectedKey = '';
let activeTab = 'overview';
let showRawTools = false;
let busy = false;
let receivedInitialResult = false;
let pendingConfirm = null;
let confirmTimer = null;

const t = () => I18N[lang];

const app = new App(
  { name: 'Context Mode Panel', version: '1.0.0' },
  {},
  { autoResize: true },
);

const $ = (id) => document.getElementById(id);

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtBytes(n) {
  const v0 = Number(n || 0);
  if (v0 < 1024) return `${Math.round(v0)} B`;
  const units = ['KB', 'MB', 'GB', 'TB'];
  let v = v0 / 1024;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i += 1;
  }
  return `${v.toFixed(1)} ${units[i]}`;
}

function fmtTokens(n) {
  const v = Number(n || 0);
  if (v < 1000) return String(Math.round(v));
  if (v < 1_000_000) return `${(v / 1000).toFixed(v >= 10_000 ? 0 : 1)}K`;
  return `${(v / 1_000_000).toFixed(1)}M`;
}

function fmtTime(ms) {
  if (!ms) return '-';
  try {
    const d = new Date(ms);
    const pad = (x) => String(x).padStart(2, '0');
    return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  } catch {
    return '-';
  }
}

function showBanner(type, text) {
  const el = $('status-banner');
  if (!el) return;
  if (!text) {
    el.className = 'banner';
    el.textContent = '';
    return;
  }
  el.className = `banner show banner-${type}`;
  el.textContent = text;
}

function extractPayload(res) {
  if (!res || typeof res !== 'object') return null;
  if (res.structuredContent && typeof res.structuredContent === 'object') {
    return res.structuredContent;
  }
  const text = res.content?.[0]?.text;
  if (typeof text === 'string' && text.trim().startsWith('{')) {
    try {
      return JSON.parse(text);
    } catch {}
  }
  return null;
}

function setConfirm(key) {
  pendingConfirm = key;
  if (confirmTimer) clearTimeout(confirmTimer);
  confirmTimer = setTimeout(() => {
    pendingConfirm = null;
    if (state) renderSources();
  }, 4500);
}

function clearConfirm() {
  pendingConfirm = null;
  if (confirmTimer) {
    clearTimeout(confirmTimer);
    confirmTimer = null;
  }
}

function applyStaticLabels() {
  const s = t();
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  $('title-heading').textContent = s.title;
  $('btn-lang').textContent = s.langToggle;
  $('btn-refresh').textContent = s.btnRefresh;
  $('tab-btn-overview').textContent = s.tabOverview;
  $('tab-btn-index').textContent = s.tabIndex;
  $('tab-btn-journal').textContent = s.tabJournal;
  $('tab-btn-doctor').textContent = s.tabDoctor;
  $('lbl-without').textContent = s.lblWithout;
  $('lbl-with').textContent = s.lblWith;
  $('kpi-calls-lbl').textContent = s.kpiCalls;
  $('kpi-saved-lbl').textContent = s.kpiSaved;
  $('kpi-tokens-lbl').textContent = s.kpiTokens;
  $('kpi-db-lbl').textContent = s.kpiDb;
  $('week-title').textContent = s.weekTitle;
  $('tools-title').textContent = s.toolsTitle;
  $('btn-tool-mode').textContent = showRawTools ? s.toolModeGrouped : s.toolModeRaw;
  $('top-title').textContent = s.topTitle;
  $('agents-title').textContent = s.agentsTitle;
  $('search-title').textContent = s.searchTitle;
  $('search-input').placeholder = s.searchPlaceholder;
  $('btn-search').textContent = s.btnSearch;
  $('sources-title').textContent = s.sourcesTitle;
  $('journal-title').textContent = s.journalTitle;
  $('events-title').textContent = s.eventsTitle;
  $('doctor-title').textContent = s.doctorTitle;
  $('btn-run-doctor').textContent = s.btnRunDoctor;
  $('doctor-db-title').textContent = s.doctorDbTitle;
  $('doctor-report-title').textContent = s.doctorReportTitle;
}

function renderProjectSelect() {
  const sel = $('project-select');
  const s = t();
  if (!state) return;
  const projects = state.projects || [];
  const opts = [
    `<option value="__all__">${esc(s.allProjects(projects.length))}</option>`,
    ...projects.map((p) => {
      const tag = p.calls > 0 ? ` (${p.reductionPct}%)` : '';
      return `<option value="${esc(p.projectKey)}">${esc(p.name + tag)}</option>`;
    }),
  ];
  sel.innerHTML = opts.join('');
  sel.value = state.selectedKey || '__all__';
}

function renderOverview() {
  const s = t();
  const sum = state.summary;

  const meta = state.selectedMeta;
  $('subtitle-path').textContent = meta?.worktree || state.dataRoot || '';

  if (sum.calls === 0) {
    $('hero-pct').textContent = '0.0%';
    $('hero-desc').textContent = s.noDataOverview;
    $('bar-without').style.width = '0%';
    $('bar-with').style.width = '0%';
    $('val-without').textContent = '0 B';
    $('val-with').textContent = '0 B';
    $('window-note').textContent = '';
  } else {
    $('hero-pct').textContent = `${sum.reductionPct.toFixed(1)}%`;
    $('hero-desc').textContent = s.heroDesc(fmtBytes(sum.produced), fmtBytes(sum.returned), fmtBytes(sum.saved));
    const maxVal = Math.max(1, sum.produced, sum.returned);
    $('bar-without').style.width = `${Math.max(2, Math.round((sum.produced / maxVal) * 100))}%`;
    $('bar-with').style.width = `${Math.max(sum.returned > 0 ? 2 : 0, Math.round((sum.returned / maxVal) * 100))}%`;
    $('val-without').textContent = fmtBytes(sum.produced);
    $('val-with').textContent = fmtBytes(sum.returned);
    $('window-note').textContent = sum.saved > 0 ? s.windowNote(fmtTokens(sum.estTokensSaved), sum.windowSharePct) : '';
  }

  const pills = [];
  pills.push(
    `<span class="pill ${sum.liveOwners > 0 ? 'pill-green' : ''}"><span class="dot ${sum.liveOwners > 0 ? 'dot-live' : ''}"></span>${esc(s.liveOwners(sum.liveOwners))}</span>`,
  );
  if (sum.redirected + sum.replaced > 0) {
    pills.push(`<span class="pill pill-blue">${esc(s.hooksPill(sum.redirected, sum.replaced))}</span>`);
  }
  $('hero-pills').innerHTML = pills.join('');

  // KPIs
  $('kpi-calls').textContent = String(sum.calls);
  $('kpi-calls-sub').textContent = s.sessionsMeta(sum.sessions, sum.agents, sum.activeDays);
  $('kpi-saved').textContent = fmtBytes(sum.saved);
  $('kpi-saved-sub').textContent = `${fmtBytes(sum.produced)} → ${fmtBytes(sum.returned)}`;
  $('kpi-tokens').textContent = `~${fmtTokens(sum.estTokensSaved)}`;
  $('kpi-tokens-sub').textContent = `${sum.windowSharePct}% / 200K`;
  $('kpi-db').textContent = fmtBytes(sum.dbBytes);
  $('kpi-db-sub').textContent = s.sourcesSub(sum.sourcesCount, sum.chunksCount);

  // 7-day stacked bars
  const week = state.week || [];
  if (week.length >= 2) {
    $('week-range').textContent = `${week[0].date} ~ ${week[week.length - 1].date}`;
  }
  const maxDay = Math.max(0, ...week.map((d) => d.totalSaved));
  if (maxDay === 0) {
    $('week-list').innerHTML = `<div class="empty">${esc(s.noWeekData)}</div>`;
  } else {
    $('week-list').innerHTML = week
      .map((d) => {
        const pctOf = (v) => (v > 0 ? Math.max(1.5, (v / maxDay) * 100) : 0);
        const segs = ['sandbox', 'index', 'redirect', 'replace']
          .map((w) => {
            const val = d.ways?.[w] || 0;
            if (val <= 0) return '';
            return `<div class="seg-${w}" style="width:${pctOf(val)}%" title="${esc(s.ways[w])}: ${esc(fmtBytes(val))}"></div>`;
          })
          .join('');
        return `<div class="week-row">
          <span class="week-date">${esc(d.label)}</span>
          <div class="week-track">${segs}</div>
          <span class="cmp-val">${esc(d.totalSaved > 0 ? fmtBytes(d.totalSaved) : '-')}</span>
        </div>`;
      })
      .join('');
  }
  $('week-legend').innerHTML = ['sandbox', 'index', 'redirect', 'replace']
    .map((w) => `<span class="legend-item"><span class="swatch seg-${w}"></span>${esc(s.ways[w])}</span>`)
    .join('');

  // Tools table
  const tools = showRawTools ? state.rawTools || [] : state.tools || [];
  $('btn-tool-mode').textContent = showRawTools ? s.toolModeGrouped : s.toolModeRaw;
  if (tools.length === 0) {
    $('tools-table').innerHTML = `<div class="empty">${esc(s.noTools)}</div>`;
  } else {
    const maxSaved = Math.max(1, ...tools.map((r) => r.saved));
    $('tools-table').innerHTML = `<table>
      <thead><tr>
        <th>${esc(s.cols.tool)}</th>
        <th class="num">${esc(s.cols.calls)}</th>
        <th class="num">${esc(s.cols.made)}</th>
        <th class="num">${esc(s.cols.sent)}</th>
        <th class="num">${esc(s.cols.saved)}</th>
        <th class="num">${esc(s.cols.pct)}</th>
      </tr></thead>
      <tbody>
        ${tools
          .map((r) => {
            const w = r.saved > 0 ? Math.max(4, Math.round((r.saved / maxSaved) * 100)) : 0;
            return `<tr>
              <td class="mono">${esc(r.name)}</td>
              <td class="num">${r.calls}</td>
              <td class="num">${esc(fmtBytes(r.produced))}</td>
              <td class="num">${esc(fmtBytes(r.returned))}</td>
              <td class="num">
                <span style="margin-right:6px;">${esc(fmtBytes(r.saved))}</span>
                <span class="mini-bar-wrap"><span class="mini-bar" style="width:${w}%"></span></span>
              </td>
              <td class="num">${r.reductionPct.toFixed(1)}%</td>
            </tr>`;
          })
          .join('')}
      </tbody>
    </table>`;
  }

  // Largest outputs
  const top = state.topOutputs || [];
  if (top.length === 0) {
    $('top-table').innerHTML = `<div class="empty">${esc(s.noTop)}</div>`;
  } else {
    $('top-table').innerHTML = `<table>
      <thead><tr>
        <th>${esc(s.cols.tool)}</th>
        <th class="num">${esc(s.cols.made)}</th>
        <th class="num">${esc(s.cols.sent)}</th>
        <th class="num">${esc(s.cols.saved)}</th>
        <th class="num">${esc(s.cols.pct)}</th>
      </tr></thead>
      <tbody>
        ${top
          .map(
            (r) => `<tr>
            <td class="mono">${esc(r.tool)}${r.detail ? ` <span style="color:var(--fg-2)">(${esc(String(r.detail).slice(0, 28))})</span>` : ''}</td>
            <td class="num">${esc(fmtBytes(r.produced))}</td>
            <td class="num">${esc(fmtBytes(r.returned))}</td>
            <td class="num">${esc(fmtBytes(r.saved))}</td>
            <td class="num">${r.reductionPct.toFixed(1)}%</td>
          </tr>`,
          )
          .join('')}
      </tbody>
    </table>`;
  }

  // Agents
  const agents = state.agents || [];
  if (agents.length === 0) {
    $('agents-table').innerHTML = `<div class="empty">${esc(s.noAgents)}</div>`;
  } else {
    const rows = [];
    for (const a of agents) {
      rows.push(`<tr>
        <td class="mono"><strong>${esc(a.name)}</strong></td>
        <td class="num">${a.calls}</td>
        <td class="num">${esc(fmtBytes(a.produced))}</td>
        <td class="num">${esc(fmtBytes(a.returned))}</td>
        <td class="num">${esc(fmtBytes(a.saved))}</td>
        <td class="num">${a.reductionPct.toFixed(1)}%</td>
      </tr>`);
      for (const sub of a.subagents || []) {
        rows.push(`<tr>
          <td class="mono" style="padding-left:18px;color:var(--fg-1);">↳ ${esc(sub.name)}</td>
          <td class="num">${sub.calls}</td>
          <td class="num">${esc(fmtBytes(sub.produced))}</td>
          <td class="num">${esc(fmtBytes(sub.returned))}</td>
          <td class="num">${esc(fmtBytes(sub.saved))}</td>
          <td class="num">${sub.reductionPct.toFixed(1)}%</td>
        </tr>`);
      }
    }
    $('agents-table').innerHTML = `<table>
      <thead><tr>
        <th>${esc(s.cols.agent)}</th>
        <th class="num">${esc(s.cols.calls)}</th>
        <th class="num">${esc(s.cols.made)}</th>
        <th class="num">${esc(s.cols.sent)}</th>
        <th class="num">${esc(s.cols.saved)}</th>
        <th class="num">${esc(s.cols.pct)}</th>
      </tr></thead>
      <tbody>${rows.join('')}</tbody>
    </table>`;
  }
}

function renderSources() {
  const s = t();
  const sources = state?.sources || [];
  const sum = state?.summary;
  $('sources-meta').textContent = sum
    ? `${sum.sourcesCount} · ${sum.chunksCount} chunks · ${fmtBytes(sum.sourcesBytes)}`
    : '';

  const isSingle = Boolean(state && state.selectedKey && state.selectedKey !== '__all__');
  $('purge-hint').textContent = isSingle ? s.purgeHint : s.purgeSelectProject;
  $('btn-purge-sources').disabled = !isSingle || busy;
  $('btn-purge-project').disabled = !isSingle || busy;
  $('btn-purge-sources').textContent =
    pendingConfirm === 'sources_all' ? s.btnPurgeSourcesConfirm : s.btnPurgeSources;
  $('btn-purge-project').textContent =
    pendingConfirm === 'project' ? s.btnPurgeProjectConfirm : s.btnPurgeProject;

  if (sources.length === 0) {
    $('sources-list').innerHTML = `<div class="empty">${esc(s.noSources)}</div>`;
    return;
  }

  $('sources-list').innerHTML = sources
    .map((src) => {
      const ck = `src:${src.projectKey}:${src.id}`;
      const isConf = pendingConfirm === ck;
      return `<div class="source-item">
        <div class="source-head">
          <div style="display:flex;align-items:center;gap:6px;min-width:0;">
            <span class="pill pill-blue">${esc(src.kind)}</span>
            <strong class="mono truncate" title="${esc(src.label)}">${esc(src.label)}</strong>
          </div>
          <div style="display:flex;align-items:center;gap:6px;">
            <span class="card-sub">${src.chunkCount} chunks · ${esc(fmtBytes(src.bytesTotal))}</span>
            <button class="btn-danger btn-xs" data-del-src="${src.id}" data-del-proj="${esc(src.projectKey)}" type="button">
              ${esc(isConf ? s.btnDeleteConfirm : s.btnDelete)}
            </button>
          </div>
        </div>
        <div class="card-sub">${esc(src.agent)} · ${esc(src.createdAt || fmtTime(src.createdTs))}</div>
      </div>`;
    })
    .join('');

  $('sources-list').querySelectorAll('button[data-del-src]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sourceId = Number(btn.getAttribute('data-del-src'));
      const projectKey = btn.getAttribute('data-del-proj');
      const ck = `src:${projectKey}:${sourceId}`;
      if (pendingConfirm !== ck) {
        setConfirm(ck);
        renderSources();
        return;
      }
      clearConfirm();
      runPurge({ projectKey, scope: 'source', sourceId });
    });
  });
}

function renderJournal() {
  const s = t();
  const counts = state?.journal?.counts || {};
  const order = ['index', 'edit', 'toolerr', 'decision', 'cmd', 'prompt'];
  $('journal-grid').innerHTML = order
    .map(
      (k) => `<div class="j-box">
        <span class="j-label">${esc(s.kinds[k] || k)}</span>
        <span class="j-val">${Number(counts[k] || 0)}</span>
      </div>`,
    )
    .join('');

  const events = state?.journal?.recentEvents || [];
  if (events.length === 0) {
    $('events-list').innerHTML = `<div class="empty">${esc(s.noEvents)}</div>`;
    return;
  }

  $('events-list').innerHTML = events
    .map((e) => {
      const detail = e.path || e.key || '';
      const bytesStr =
        e.produced > 0
          ? `${fmtBytes(e.produced)} → ${fmtBytes(e.returned)}`
          : e.bytes > 0
            ? fmtBytes(e.bytes)
            : '';
      const badgeCls = e.kind === 'toolerr' ? 'pill-red' : e.kind === 'index' ? 'pill-blue' : '';
      return `<div class="event-row">
        <div class="event-main">
          <span class="pill ${badgeCls}">${esc(e.kind)}</span>
          <span class="mono">${esc(e.tool || '-')}</span>
          <span class="event-detail" title="${esc(detail)}">${esc(detail)}</span>
        </div>
        <div style="display:flex;align-items:center;gap:8px;color:var(--fg-1);">
          ${bytesStr ? `<span class="mono">${esc(bytesStr)}</span>` : ''}
          <span>${esc(fmtTime(e.createdAt))}</span>
        </div>
      </div>`;
    })
    .join('');
}

function renderDoctor() {
  const s = t();
  if (!doctorData) {
    $('doctor-checks').innerHTML = `<div class="empty">${esc(s.loading)}</div>`;
    return;
  }

  const pillMap = { ok: 'pill-green', warn: 'pill-amber', error: 'pill-red', info: 'pill-blue' };
  $('doctor-checks').innerHTML = (doctorData.checks || [])
    .map(
      (c) => `<div class="check-item">
        <div class="check-head">
          <strong>${esc(c.title)}</strong>
          <span class="pill ${pillMap[c.status] || ''}">${esc(s.statusLabels[c.status] || c.status)}</span>
        </div>
        <div class="card-sub mono" style="word-break:break-all;">${esc(c.detail)}</div>
      </div>`,
    )
    .join('');

  const dbs = doctorData.databases || [];
  if (dbs.length === 0) {
    $('doctor-db-table').innerHTML = `<div class="empty">${esc(s.noTools)}</div>`;
  } else {
    $('doctor-db-table').innerHTML = `<table>
      <thead><tr>
        <th>${esc(s.cols.project)}</th>
        <th class="num">${esc(s.cols.schema)}</th>
        <th class="num">${esc(s.cols.size)}</th>
        <th class="num">${esc(s.cols.status)}</th>
      </tr></thead>
      <tbody>
        ${dbs
          .map(
            (d) => `<tr>
            <td class="mono" title="${esc(d.worktree)}">${esc(d.worktree)}</td>
            <td class="num">v${d.userVersion}</td>
            <td class="num">${esc(fmtBytes(d.dbBytes + d.walBytes))}</td>
            <td class="num"><span class="pill ${d.ok ? 'pill-green' : 'pill-red'}">${esc(d.quickCheck)}</span></td>
          </tr>`,
          )
          .join('')}
      </tbody>
    </table>`;
  }

  const rep = doctorData.latestReport;
  if (rep) {
    $('doctor-report-card').style.display = 'flex';
    $('doctor-report-name').textContent = `${rep.name} (${rep.totalReports})`;
    $('doctor-report-pre').textContent = rep.preview;
  } else {
    $('doctor-report-card').style.display = 'none';
  }
}

function renderAll() {
  if (!state) return;
  applyStaticLabels();
  renderProjectSelect();
  renderOverview();
  renderSources();
  renderJournal();
  if (doctorData) renderDoctor();
}

async function fetchDashboard(projectKeyArg, quiet = false) {
  if (busy) return;
  busy = true;
  $('btn-refresh').disabled = true;
  if (!quiet) showBanner('info', t().loading);
  try {
    const res = await app.callServerTool({
      name: 'app_get_dashboard',
      arguments: projectKeyArg ? { projectKey: projectKeyArg } : {},
    });
    const payload = extractPayload(res);
    if (res?.isError || !payload?.ok) {
      showBanner('error', t().errGeneric(payload?.error || res?.content?.[0]?.text || 'Unknown'));
    } else {
      state = payload;
      selectedKey = payload.selectedKey;
      renderAll();
      if (!quiet) showBanner('success', t().refreshed);
      else showBanner('', '');
    }
  } catch (err) {
    showBanner('error', t().errGeneric(err?.message || err));
  } finally {
    busy = false;
    $('btn-refresh').disabled = false;
  }
}

async function runSearch(query) {
  const s = t();
  const q = String(query || '').trim();
  const box = $('search-results');
  if (!q) {
    $('search-meta').textContent = '';
    box.innerHTML = `<div class="empty">${esc(s.searchPrompt)}</div>`;
    return;
  }
  $('btn-search').disabled = true;
  box.innerHTML = `<div class="empty">${esc(s.searching)}</div>`;
  try {
    const res = await app.callServerTool({
      name: 'app_search_index',
      arguments: { projectKey: selectedKey || '__all__', query: q, limit: 20 },
    });
    const payload = extractPayload(res);
    if (res?.isError || !payload?.ok) {
      box.innerHTML = `<div class="empty">${esc(t().errGeneric(payload?.error || 'Search error'))}</div>`;
      return;
    }
    const hits = payload.hits || [];
    $('search-meta').textContent = hits.length > 0 ? s.searchFound(hits.length, payload.total) : '';
    if (hits.length === 0) {
      box.innerHTML = `<div class="empty">${esc(s.searchNoHits(q))}</div>`;
      return;
    }
    box.innerHTML = hits
      .map((h) => {
        const htmlSnip = esc(h.snippet).replace(/\[\[(.*?)\]\]/g, '<mark>$1</mark>');
        return `<div class="hit-item">
          <div class="hit-head">
            <strong class="mono truncate" title="${esc(h.label)}">${esc(h.label)}</strong>
            <span class="card-sub">${esc(h.projectName)} · #${h.ord}${h.title ? ` · ${esc(h.title)}` : ''}</span>
          </div>
          <pre class="hit-snip">${htmlSnip}</pre>
        </div>`;
      })
      .join('');
  } catch (err) {
    box.innerHTML = `<div class="empty">${esc(t().errGeneric(err?.message || err))}</div>`;
  } finally {
    $('btn-search').disabled = false;
  }
}

async function fetchDoctor() {
  $('btn-run-doctor').disabled = true;
  try {
    const res = await app.callServerTool({ name: 'app_get_doctor', arguments: {} });
    const payload = extractPayload(res);
    if (res?.isError || !payload?.ok) {
      showBanner('error', t().errGeneric(payload?.error || 'Doctor failed'));
    } else {
      doctorData = payload;
      renderDoctor();
    }
  } catch (err) {
    showBanner('error', t().errGeneric(err?.message || err));
  } finally {
    $('btn-run-doctor').disabled = false;
  }
}

async function runPurge(args) {
  if (busy) return;
  busy = true;
  showBanner('info', t().loading);
  try {
    const res = await app.callServerTool({ name: 'app_purge_data', arguments: args });
    const payload = extractPayload(res);
    if (res?.isError || !payload?.ok) {
      showBanner('error', t().errGeneric(payload?.error || res?.content?.[0]?.text || 'Purge failed'));
    } else {
      if (payload.dashboard) {
        state = payload.dashboard;
        selectedKey = state.selectedKey;
        renderAll();
      }
      showBanner('success', t().purgeDone(payload.deletedRows ?? 0));
    }
  } catch (err) {
    showBanner('error', t().errGeneric(err?.message || err));
  } finally {
    busy = false;
    renderSources();
  }
}

// Tabs
document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const next = btn.getAttribute('data-tab');
    activeTab = next;
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b === btn));
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.toggle('active', p.id === `panel-${next}`));
    if (next === 'doctor' && !doctorData) {
      fetchDoctor();
    }
  });
});

$('project-select').addEventListener('change', (ev) => {
  clearConfirm();
  selectedKey = ev.target.value;
  fetchDashboard(selectedKey, true);
});

$('btn-refresh').addEventListener('click', () => {
  fetchDashboard(selectedKey, false);
  if (activeTab === 'doctor') fetchDoctor();
});

$('btn-lang').addEventListener('click', () => {
  manualLang = true;
  lang = lang === 'zh' ? 'en' : 'zh';
  applyStaticLabels();
  if (state) renderAll();
  if (doctorData) renderDoctor();
});

$('btn-tool-mode').addEventListener('click', () => {
  showRawTools = !showRawTools;
  if (state) renderOverview();
});

$('search-form').addEventListener('submit', (ev) => {
  ev.preventDefault();
  runSearch($('search-input').value);
});

$('btn-run-doctor').addEventListener('click', () => fetchDoctor());

$('btn-purge-sources').addEventListener('click', () => {
  if (!selectedKey || selectedKey === '__all__') return;
  if (pendingConfirm !== 'sources_all') {
    setConfirm('sources_all');
    renderSources();
    return;
  }
  clearConfirm();
  runPurge({ projectKey: selectedKey, scope: 'sources_all' });
});

$('btn-purge-project').addEventListener('click', () => {
  if (!selectedKey || selectedKey === '__all__') return;
  if (pendingConfirm !== 'project') {
    setConfirm('project');
    renderSources();
    return;
  }
  clearConfirm();
  runPurge({ projectKey: selectedKey, scope: 'project' });
});

// MCP App host hooks (must register BEFORE connect)
app.onerror = (err) => {
  showBanner('error', t().errGeneric(err?.message || err));
};

app.ontoolresult = (result) => {
  const payload = extractPayload(result);
  if (payload?.ok && payload.summary) {
    receivedInitialResult = true;
    state = payload;
    selectedKey = payload.selectedKey;
    renderAll();
  } else if (!state) {
    fetchDashboard('', true);
  }
};

app.onhostcontextchanged = (ctx) => {
  try {
    if (ctx?.theme) applyDocumentTheme(ctx.theme);
    if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
    if (!manualLang && ctx?.locale) {
      const next = detectLang(ctx.locale);
      if (next !== lang) {
        lang = next;
        applyStaticLabels();
        if (state) renderAll();
        if (doctorData) renderDoctor();
      }
    }
  } catch {}
};

async function init() {
  applyStaticLabels();
  $('search-results').innerHTML = `<div class="empty">${esc(t().searchPrompt)}</div>`;
  try {
    await app.connect(undefined, { timeout: 8000 });
    try {
      const ctx = app.getHostContext();
      if (ctx?.theme) applyDocumentTheme(ctx.theme);
      if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
      if (!manualLang && ctx?.locale) {
        const next = detectLang(ctx.locale);
        if (next !== lang) {
          lang = next;
          applyStaticLabels();
        }
      }
    } catch {}
    $('subtitle-path').textContent = t().connectedLoading;
    setTimeout(() => {
      if (!receivedInitialResult && !state) {
        fetchDashboard('', true);
      }
    }, 300);
  } catch (err) {
    showBanner('error', t().initErr(err?.message || err));
    $('subtitle-path').textContent = t().initErr(err?.message || err);
  }
}

init();
