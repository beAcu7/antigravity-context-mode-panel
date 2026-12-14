<#
  Antigravity Context Mode Panel - Windows One-Click Installer
  Supports both local execution (.\install.ps1) and remote one-liner:
    irm https://raw.githubusercontent.com/beAcu7/antigravity-context-mode-panel/main/install.ps1 | iex
#>
param(
  [string]$PluginDir = (Join-Path $env:USERPROFILE '.gemini\config\plugins\context-mode-app'),
  [string]$RepoZipUrl = 'https://github.com/beAcu7/antigravity-context-mode-panel/archive/refs/heads/main.zip',
  [switch]$RebuildUi
)

$ErrorActionPreference = 'Stop'

function Info([string]$msg) { Write-Host "[context-mode-app] $msg" -ForegroundColor Cyan }
function Ok([string]$msg)   { Write-Host "[context-mode-app] $msg" -ForegroundColor Green }
function Warn([string]$msg) { Write-Host "[context-mode-app] $msg" -ForegroundColor Yellow }

# 1. Check Node.js >= 22.5 (required for built-in node:sqlite)
$nodeCmd = Get-Command node -ErrorAction SilentlyContinue
if (-not $nodeCmd) {
  throw "Node.js is required (>= 22.5 for built-in node:sqlite). Install from https://nodejs.org/ and re-run."
}
$nodeVerRaw = (& node -v).Trim()
if ($nodeVerRaw -match '^v(\d+)\.(\d+)\.') {
  $maj = [int]$Matches[1]
  $min = [int]$Matches[2]
  if ($maj -lt 22 -or ($maj -eq 22 -and $min -lt 5)) {
    throw "Node.js $nodeVerRaw detected; Node.js >= 22.5 is required for built-in node:sqlite."
  }
}
Info "Node.js $nodeVerRaw detected."

# 2. Locate source root (local directory or downloaded GitHub archive)
$ScriptRoot = if ($PSScriptRoot) { $PSScriptRoot } else { $null }
$TempRoot = $null
if ($ScriptRoot -and (Test-Path -LiteralPath (Join-Path $ScriptRoot 'plugin.json')) -and (Test-Path -LiteralPath (Join-Path $ScriptRoot 'server\index.mjs'))) {
  $SourceRoot = [IO.Path]::GetFullPath($ScriptRoot)
  Info "Installing from local directory: $SourceRoot"
} else {
  $TempRoot = Join-Path ([IO.Path]::GetTempPath()) ("agy-ctx-panel-" + [guid]::NewGuid().ToString('N').Substring(0, 8))
  $ZipPath = Join-Path $TempRoot 'repo.zip'
  New-Item -ItemType Directory -Force -Path $TempRoot | Out-Null
  Info "Downloading plugin bundle from $RepoZipUrl ..."
  Invoke-WebRequest -Uri $RepoZipUrl -OutFile $ZipPath -UseBasicParsing
  Expand-Archive -Path $ZipPath -DestinationPath $TempRoot -Force
  $extracted = Get-ChildItem -LiteralPath $TempRoot -Directory | Select-Object -First 1
  if (-not $extracted) { throw "Failed to extract plugin archive." }
  $SourceRoot = $extracted.FullName
}

try {
  $TargetRoot = [IO.Path]::GetFullPath($PluginDir)

  # 3. Optionally rebuild server/app.html
  $appHtmlSrc = Join-Path $SourceRoot 'server\app.html'
  if ($RebuildUi -or -not (Test-Path -LiteralPath $appHtmlSrc)) {
    Info "Building server/app.html..."
    Push-Location (Join-Path $SourceRoot 'server')
    try {
      if (-not (Test-Path -LiteralPath 'node_modules')) {
        & npm.cmd install --no-audit --no-fund
        if ($LASTEXITCODE -ne 0) { throw "npm install failed with exit code $LASTEXITCODE" }
      }
      & node build.mjs
      if ($LASTEXITCODE -ne 0) { throw "UI build failed with exit code $LASTEXITCODE" }
    } finally {
      Pop-Location
    }
  }

  # 4. Copy plugin files (excluding server/node_modules so runtime stays zero-dependency)
  if ($TargetRoot -ine $SourceRoot) {
    New-Item -ItemType Directory -Force -Path $TargetRoot | Out-Null

    foreach ($file in @('plugin.json', 'mcp_config.json', 'README.md', 'README.en.md', 'LICENSE', 'install.ps1', 'uninstall.ps1')) {
      $src = Join-Path $SourceRoot $file
      if (Test-Path -LiteralPath $src) {
        Copy-Item -LiteralPath $src -Destination (Join-Path $TargetRoot $file) -Force
      }
    }

    foreach ($dir in @('assets', 'skills')) {
      $srcDir = Join-Path $SourceRoot $dir
      if (Test-Path -LiteralPath $srcDir) {
        $dstDir = Join-Path $TargetRoot $dir
        New-Item -ItemType Directory -Force -Path $dstDir | Out-Null
        Copy-Item -Path (Join-Path $srcDir '*') -Destination $dstDir -Recurse -Force
      }
    }

    $dstServer = Join-Path $TargetRoot 'server'
    New-Item -ItemType Directory -Force -Path $dstServer | Out-Null
    foreach ($sf in @('index.mjs', 'app.html', 'build.mjs', 'package.json')) {
      $src = Join-Path $SourceRoot "server\$sf"
      if (Test-Path -LiteralPath $src) {
        Copy-Item -LiteralPath $src -Destination (Join-Path $dstServer $sf) -Force
      }
    }

    $srcUi = Join-Path $SourceRoot 'server\ui-src'
    if (Test-Path -LiteralPath $srcUi) {
      $dstUi = Join-Path $dstServer 'ui-src'
      New-Item -ItemType Directory -Force -Path $dstUi | Out-Null
      Copy-Item -Path (Join-Path $srcUi '*') -Destination $dstUi -Recurse -Force
    }
  }

  Ok "Installed plugin to: $TargetRoot"
  Info "Restart Antigravity App to open 'Context Mode' from the left sidebar, aux pane '+' menu, or /context-mode-panel."
} finally {
  if ($TempRoot -and (Test-Path -LiteralPath $TempRoot)) {
    Remove-Item -LiteralPath $TempRoot -Recurse -Force -ErrorAction SilentlyContinue
  }
}
