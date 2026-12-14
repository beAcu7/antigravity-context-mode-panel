# Antigravity Context Mode Panel

**简体中文** | [English](README.en.md)

一个独立、无侵入、零运行时依赖的 **Antigravity 插件与可视化 MCP App 仪表盘**，为 **[context-mode](https://github.com/mksglu/context-mode)** 提供原生桌面可视化面板：直接在 Antigravity 左侧边栏或右侧辅助面板中实时查看上下文节省统计、近 7 天趋势、按工具与 Agent 压缩排行、在线 FTS5 全文检索、会话日志与环境健康诊断。

> **设计原则**：不修改 `context-mode` 本体源码，不干扰现有 `context-mode` 进程运行，可与主项目独立升级。

## 界面效果预览

### 总览仪表盘（浅色主题 · 中文）

![Context Mode 总览面板（中文浅色）](assets/preview-panel-zh.png)

<details>
<summary>查看更多界面截图（深色主题 / FTS5 全文检索 / 英文界面）</summary>

#### 深色主题自适应
![Context Mode 深色主题面板](assets/preview-panel-dark.png)

#### FTS5 实时全文检索与索引源管理
![Context Mode 索引与检索面板](assets/preview-search-zh.png)

#### English UI Preview (Click `中 / EN` at top-right to toggle anytime)
![Context Mode Panel English UI](assets/preview-panel-en.png)

</details>

## 零侵入本地架构

![Antigravity Context Mode Panel 零侵入本地架构图](assets/architecture-overview.png)

## 核心特性

- **原生 MCP App 双入口**：注册 `ui://context-mode-app/app.html`（`text/html;profile=mcp-app`），支持从 Antigravity **左侧边栏（`global`）**、**右侧辅助面板 `+` 号菜单（`aux_pane`）** 或对话斜杠命令 **`/context-mode-panel`** 打开。
- **零运行时依赖**：`server/index.mjs` 仅使用 Node.js 内置模块（含内置 `node:sqlite`），面板前端已预构建为单文件 `server/app.html`，安装即用、无需执行 `npm install`。
- **多项目自动发现与汇总**：自动扫描 `~/.context-mode/projects/*/context.db`（支持 `$CONTEXT_MODE_DATA_DIR`），可按项目切换或查看「全部项目」汇总。
- **完整上下文压缩指标**：与 `/ctx-stats` 保持一致的统计口径，包含节省比例、未使用 vs 使用对比条、预估省 Token 与 200K 上下文窗口占比、近 7 天分方式（沙箱 / 索引+检索 / Hook 重定向 / Hook 截断）堆叠趋势、按工具（合并/原始切换）与按 Agent/Subagent 排行。
- **实时 FTS5 全文检索与安全清理**：无需唤醒模型即可直接检索本地 `context.db` 已索引内容（高亮匹配片段），查看已索引源，并通过二次确认安全清理单条索引、清空索引源或重置项目数据（同步维护 `chunks_tri` 与 `line_units`）。
- **环境与数据库自检（Doctor）**：一键检查 Node.js / `node:sqlite`、Antigravity 全局 `mcp_config.json`、Skills 安装状态、各项目 SQLite `PRAGMA quick_check` 完整性、WAL 文件大小与实时进程数，并预览最近保存的 `doctor-*.md` 报告。
- **原生主题与双语切换**：自动跟随 Antigravity 浅色/深色主题与宿主语言，支持右上角 `中 / EN` 一键切换。

## 环境要求

- **Antigravity 桌面端**（支持 MCP Apps）
- **Node.js >= 22.5**（用于内置 `node:sqlite`；与 `context-mode` 本身要求一致）
- 已安装并使用 **[mksglu/context-mode](https://github.com/mksglu/context-mode)**（产生 `~/.context-mode/projects/*/context.db`）

## 快速安装（Windows PowerShell）

### 方式一：一键远程安装（推荐）

```powershell
irm https://raw.githubusercontent.com/beAcu7/antigravity-context-mode-panel/main/install.ps1 | iex
```

脚本会自动下载插件并安装至 `%USERPROFILE%\.gemini\config\plugins\context-mode-app`。

### 方式二：本地克隆安装

```powershell
git clone https://github.com/beAcu7/antigravity-context-mode-panel.git
cd antigravity-context-mode-panel
powershell -NoProfile -ExecutionPolicy Bypass -File .\install.ps1
```

## 使用方法

1. 安装完成后，**重启一次 Antigravity 桌面端**。
2. 通过以下任意方式打开面板：
   - 点击左侧边栏插件区的 **Context Mode**
   - 在右侧辅助面板点击 `+` 号选择 **Context Mode**
   - 在对话中输入 `/context-mode-panel` 或直接说“打开 Context Mode 面板”

## 目录结构

```text
antigravity-context-mode-panel/
├── plugin.json                        # Antigravity 插件清单
├── mcp_config.json                    # MCP 服务配置（仅使用 ${PLUGIN_ROOT}）
├── install.ps1 / uninstall.ps1        # Windows 一键安装 / 卸载脚本
├── LICENSE                            # MIT 开源协议
├── README.md / README.en.md           # 中 / 英文说明文档
├── assets/                            # 插件图标、高清截图与架构图
├── skills/context-mode-panel/         # 对话技能与斜杠命令 (/context-mode-panel)
└── server/
    ├── index.mjs                      # 零依赖 stdio MCP App 服务端（node:sqlite）
    ├── app.html                       # 预构建单文件 MCP App 前端页面
    ├── build.mjs                      # esbuild 单文件 HTML 构建脚本
    ├── package.json                   # 仅含前端打包期 devDependencies
    └── ui-src/                        # 前端源码（template.html + app.js）
```

## 二次开发（修改 UI 后重新打包）

```powershell
cd server
npm install
npm run build
```

`server/index.mjs` 每次打开面板都会读取 `server/app.html`，因此重新打包后关闭并重新打开面板即可生效。

## 卸载

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\.gemini\config\plugins\context-mode-app\uninstall.ps1"
```

> 卸载仅移除本插件目录，不会删除 `~/.context-mode/` 下的数据库或原有的 `context-mode` MCP 配置。

## 隐私与安全

- **100% 本地运行**：不发起任何网络请求，无任何遥测或外部上报。
- **只读优先**：总览、检索、日志与诊断均使用 SQLite 只读模式 + `BEGIN DEFERRED` WAL 快照，不与正在运行的 `context-mode` 服务争抢写锁。
- **二次确认写操作**：所有清理/重置操作均需二次点击确认，并在 `BEGIN IMMEDIATE` 事务内原子执行。

## 致谢与声明

- 本项目为 **[mksglu/context-mode](https://github.com/mksglu/context-mode)** 的非官方社区配套可视化插件（独立代码实现，未包含主项目源码）。
- 交互式面板基于 **[MCP Apps SDK (`@modelcontextprotocol/ext-apps`)](https://github.com/modelcontextprotocol/ext-apps)** 构建。

## 开源协议

[MIT](LICENSE)
