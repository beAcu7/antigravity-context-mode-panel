<#
  Antigravity Context Mode Dashboard Plugin - Uninstaller
  Removes ~/.gemini/config/plugins/context-mode-app while preserving ~/.context-mode data.
#>
param(
  [string]$PluginDir = (Join-Path $env:USERPROFILE '.gemini\config\plugins\context-mode-app')
)

$ErrorActionPreference = 'Stop'

if (Test-Path -LiteralPath $PluginDir) {
  Remove-Item -LiteralPath $PluginDir -Recurse -Force
  Write-Host "[context-mode-app] Removed plugin directory: $PluginDir" -ForegroundColor Green
} else {
  Write-Host "[context-mode-app] Plugin directory not found: $PluginDir" -ForegroundColor Yellow
}

Write-Host "[context-mode-app] Preserved ~/.context-mode/ and your existing context-mode MCP configuration." -ForegroundColor Cyan
