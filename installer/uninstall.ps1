[CmdletBinding()]
param(
    [string]$GamePath,
    [switch]$DryRun
)

$ErrorActionPreference = 'Stop'

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$packRoot  = Split-Path -Parent $scriptDir
$lastInstall = Join-Path $scriptDir 'last-install.json'

function Write-Step([string]$Message) {
    Write-Host "[RU modpack] $Message"
}

function Find-Game {
    $candidates = New-Object System.Collections.Generic.List[string]
    try {
        $steam = (Get-ItemProperty -Path 'HKCU:\Software\Valve\Steam' -Name SteamPath -ErrorAction Stop).SteamPath
        if ($steam) {
            $steam = $steam -replace '/', '\'
            $candidates.Add($steam)
            $vdf = Join-Path $steam 'steamapps\libraryfolders.vdf'
            if (Test-Path -LiteralPath $vdf) {
                $raw = Get-Content -LiteralPath $vdf -Raw
                foreach ($m in [regex]::Matches($raw, '"path"\s+"([^"]+)"')) {
                    $candidates.Add(($m.Groups[1].Value -replace '\\\\', '\' -replace '/', '\'))
                }
            }
        }
    } catch { }

    foreach ($lib in ($candidates | Select-Object -Unique)) {
        $common = Join-Path $lib 'steamapps\common'
        if (-not (Test-Path -LiteralPath $common)) { continue }
        $direct = Join-Path $common 'double side spy'
        if (Test-Path -LiteralPath (Join-Path $direct 'SpyAlliance.exe')) { return $direct }
        Get-ChildItem -LiteralPath $common -Directory -ErrorAction SilentlyContinue | ForEach-Object {
            if (Test-Path -LiteralPath (Join-Path $_.FullName 'SpyAlliance.exe')) { return $_.FullName }
        }
    }
    return $null
}

if (-not $GamePath -and (Test-Path -LiteralPath $lastInstall)) {
    try {
        $last = Get-Content -LiteralPath $lastInstall -Raw | ConvertFrom-Json
        if ($last.gamePath) { $GamePath = $last.gamePath }
    } catch { }
}
if (-not $GamePath) { $GamePath = Find-Game }
if (-not $GamePath) {
    Write-Host 'Game folder not found automatically.'
    $GamePath = Read-Host 'Enter the full path to the folder containing SpyAlliance.exe'
}
if (-not $GamePath) { throw 'No game folder specified.' }
$GamePath = $GamePath.Trim().Trim('"')
if (-not (Test-Path -LiteralPath $GamePath)) { throw "Folder not found: $GamePath" }

$appSrc = Join-Path $GamePath 'resources\app\src'
$playerPath = Join-Path $appSrc 'player.loader.js'
$modDir = Join-Path $appSrc 'mod'
$subsDst = Join-Path $modDir 'subs'
$backupDir = Join-Path $modDir '_ru-modpack-backup'
$manifestPath = Join-Path $modDir 'ru-modpack.json'

Write-Step "Game: $GamePath"
Write-Step "Mode: $(if ($DryRun) { 'dry run' } else { 'uninstall' })"

$installedFiles = @()
if (Test-Path -LiteralPath $manifestPath) {
    try {
        $manifest = Get-Content -LiteralPath $manifestPath -Raw | ConvertFrom-Json
        if ($manifest.files) { $installedFiles = @($manifest.files) }
    } catch {
        Write-Step 'Could not read install manifest; using known file names.'
    }
}
if ($installedFiles.Count -eq 0) {
    $installedFiles = @('ru.js', 'ru-subs.js')
}

if (-not (Test-Path -LiteralPath $playerPath)) {
    throw "player.loader.js not found: $playerPath"
}

if ($DryRun) {
    Write-Step "Would remove the RU-MODPACK block from: $playerPath"
    Write-Step "Would remove installed files: $($installedFiles -join ', ')"
    Write-Step "Would restore backups from: $backupDir"
    Write-Step 'Dry run complete.'
    exit 0
}

$loaderText = Get-Content -LiteralPath $playerPath -Raw
$blockPatterns = @(
    '(?s)\r?\n?// RU-MODPACK-START.*?// RU-MODPACK-END\r?\n?',
    '(?s)\r?\n?// RU-MOD-START.*?// RU-MOD-END\r?\n?',
    '(?s)\r?\n?// RU-SUBS-START.*?// RU-SUBS-END\r?\n?'
)
$newText = $loaderText
foreach ($pattern in $blockPatterns) {
    $newText = [regex]::Replace($newText, $pattern, '')
}
if ($newText -ne $loaderText) {
    Set-Content -LiteralPath $playerPath -Value ($newText.TrimEnd() + "`r`n") -Encoding UTF8
    Write-Step 'Loader block removed.'
} else {
    Write-Step 'Loader block not found; nothing to remove there.'
}

foreach ($rel in $installedFiles) {
    if ($rel -eq 'ru.js' -or $rel -eq 'ru-subs.js') {
        $backup = Join-Path $backupDir $rel
        $target = Join-Path $modDir $rel
        if (Test-Path -LiteralPath $backup) {
            Copy-Item -LiteralPath $backup -Destination $target -Force
            Remove-Item -LiteralPath $backup -Force
            Write-Step "Restored previous $rel."
        } else {
            if (Test-Path -LiteralPath $target) {
                Remove-Item -LiteralPath $target -Force
                Write-Step "Removed $rel."
            }
        }
        continue
    }

    if ($rel -notmatch '^subs[\\/][A-Za-z0-9_-]+\.json$') { continue }
    $target = Join-Path $modDir $rel
    if (Test-Path -LiteralPath $target) {
        Remove-Item -LiteralPath $target -Force
        Write-Step "Removed $rel."
    }
}

if (Test-Path -LiteralPath $backupDir) {
    $left = @(Get-ChildItem -LiteralPath $backupDir -Force -ErrorAction SilentlyContinue)
    if ($left.Count -eq 0) { Remove-Item -LiteralPath $backupDir -Force }
}

if (Test-Path -LiteralPath $subsDst) {
    $leftSubs = @(Get-ChildItem -LiteralPath $subsDst -Force -ErrorAction SilentlyContinue)
    if ($leftSubs.Count -eq 0) { Remove-Item -LiteralPath $subsDst -Force }
}

if (Test-Path -LiteralPath $manifestPath) { Remove-Item -LiteralPath $manifestPath -Force }
if (Test-Path -LiteralPath $lastInstall) { Remove-Item -LiteralPath $lastInstall -Force }

Write-Step 'Uninstalled.'
Write-Step 'Close the game before uninstalling, then launch it normally.'
