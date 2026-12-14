# Antigravity Context Mode Panel

[简体中文](README.md) | **English**

A standalone, non-invasive, zero-runtime-dependency **Antigravity Plugin & Visual MCP App Dashboard** for **[context-mode](https://github.com/mksglu/context-mode)**. Inspect token/byte savings, 7-day stacked trends, per-tool and per-agent breakdowns, live FTS5 full-text index search, session journals, and health diagnostics directly inside Antigravity's left sidebar or auxiliary pane.

> **Non-invasive by design**: Never modifies `context-mode` source code or interferes with running `context-mode` MCP processes. Upgrade `context-mode` independently at any time.

## Preview

### Overview Dashboard (English · Light Theme)

![Context Mode Panel English UI](assets/preview-panel-en.png)

<details>
<summary>More screenshots (Dark Theme / Live FTS5 Search / Chinese UI)</summary>

#### Dark Theme (Auto-follows Antigravity host theme)
![Context Mode Dark Theme](assets/preview-panel-dark.png)

#### Live FTS5 Index Search & Source Cleanup
![Context Mode FTS5 Search Panel](assets/preview-search-zh.png)

#### Chinese UI Preview (Toggle `中 / EN` anytime at top-right)
![Context Mode Panel Chinese UI](assets/preview-panel-zh.png)

</details>

## Architecture

![Antigravity Context Mode Panel Architecture](assets/architecture-overview.png)

## Key Features

- **Native Antigravity MCP App Entrypoints**: Exposes `ui://context-mode-app/app.html` (`text/html;profile=mcp-app`) across both the **left sidebar (`global`)** and **auxiliary pane `+` menu (`aux_pane`)**, plus the `/context-mode-panel` slash command.
- **Zero Runtime Dependencies**: `server/index.mjs` relies exclusively on Node.js built-ins (including `node:sqlite`), and the frontend is prebuilt into a single self-contained `server/app.html` — no `npm install` needed by end users.
- **Multi-Project Discovery & Aggregation**: Automatically discovers every `~/.context-mode/projects/*/context.db` (respecting `$CONTEXT_MODE_DATA_DIR`), letting you switch between projects or view an **All Projects** aggregate.
- **Complete Savings Analytics**: Matches `/ctx-stats` semantics — reduction %, before/after comparison bars, estimated tokens saved & 200K context window share, 7-day stacked activity chart (Sandbox / Index + Search / Hook Redirect / Hook Replace), grouped or raw tool tables, largest outputs, and per-agent/subagent metrics.
- **Live FTS5 Search & Safe Index Cleanup**: Search indexed chunks directly in SQLite FTS5 with highlighted snippets, inspect stored sources, and safely delete individual sources, clear all sources, or reset a project DB with two-click confirmation (cleanly updating `chunks_tri` and `line_units`).
- **Diagnostics (Doctor) Tab**: Live checks for Node.js & `node:sqlite`, Antigravity `~/.gemini/config/mcp_config.json`, global skills, SQLite `PRAGMA quick_check` integrity, WAL size, active server PIDs, and latest saved `doctor-*.md` report preview.
- **Adaptive Theme & Bilingual UI**: Automatically inherits Antigravity light/dark host CSS variables and locale, with one-click `中 / EN` switching.

## Requirements

- **Antigravity Desktop App** (with MCP Apps support)
- **Node.js >= 22.5** (for built-in `node:sqlite`)
- **[mksglu/context-mode](https://github.com/mksglu/context-mode)** installed and active (writing to `~/.context-mode/projects/*/context.db`)

## Quick Install (Windows PowerShell)

### Option 1: One-Line Remote Install (Recommended)

```powershell
irm https://raw.githubusercontent.com/beAcu7/antigravity-context-mode-panel/main/install.ps1 | iex
```

Installs directly to `%USERPROFILE%\.gemini\config\plugins\context-mode-app`.

### Option 2: Local Clone Install

```powershell
git clone https://github.com/beAcu7/antigravity-context-mode-panel.git
cd antigravity-context-mode-panel
powershell -NoProfile -ExecutionPolicy Bypass -File .\install.ps1
```

## Usage

1. Restart **Antigravity** once after installation.
2. Open the panel via any of these entrypoints:
   - Click **Context Mode** in the left sidebar Plugins section
   - Click `+` in the auxiliary pane and choose **Context Mode**
   - Run `/context-mode-panel` or ask `"Open the Context Mode dashboard panel"` in chat

## Development (Rebuilding the UI)

```powershell
cd server
npm install
npm run build
```

`server/index.mjs` reads `server/app.html` on each view load, so reopening the panel reflects UI rebuilds immediately.

## Uninstall

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\.gemini\config\plugins\context-mode-app\uninstall.ps1"
```

Uninstalling removes only this plugin folder and preserves `~/.context-mode/` data and your existing `context-mode` MCP configuration.

## Privacy & Safety

- **100% Local**: Zero external network calls or telemetry.
- **Read-Only First**: Overview, search, journal, and doctor queries open SQLite in `{ readOnly: true }` mode inside `BEGIN DEFERRED` WAL snapshots so they never contend with live `context-mode` writers.
- **Guarded Writes**: Destructive purge actions require two-click confirmation and run atomically inside `BEGIN IMMEDIATE`.

## Credits

- Unofficial community companion plugin for **[mksglu/context-mode](https://github.com/mksglu/context-mode)** (written independently from scratch).
- Visual panel powered by **[MCP Apps SDK (`@modelcontextprotocol/ext-apps`)](https://github.com/modelcontextprotocol/ext-apps)**.

## License

[MIT](LICENSE)
