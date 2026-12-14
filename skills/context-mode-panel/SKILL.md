---
name: context-mode-panel
description: Open the interactive Antigravity Context Mode MCP App dashboard panel to inspect token/byte savings, 7-day trends, per-tool & per-agent metrics, live FTS5 index search, diagnostics, and index cleanup. Trigger on requests like "open context mode panel", "打开 context-mode 面板", "查看上下文压缩仪表盘", or "context mode dashboard".
---

# Context Mode Dashboard Panel / Context Mode 可视化面板

Use the `open_panel` tool exposed by the `context-mode-app_panel` MCP server:

1. **Open the visual dashboard / 打开可视化面板**:
   Call `open_panel` with `{}` to display savings metrics, 7-day stacked trends, tool breakdowns, live FTS5 search, session journal, and diagnostics in Antigravity's left sidebar or auxiliary pane (`aux_pane`).
2. **Read-only by default / 默认只读无侵入**:
   Opening and refreshing the panel only opens `context.db` in read-only WAL snapshot mode and never modifies `context-mode` source code or interferes with running `context-mode` MCP processes.
