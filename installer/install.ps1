[CmdletBinding()]
param(
    [string]$GamePath,
    [switch]$DryRun
)

$ErrorActionPreference = 'Stop'

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$packRoot  = Split-Path -Parent $scriptDir
$srcMod    = Join-Path $packRoot 'mod'
$srcSubs   = Join-Path $srcMod 'subs'
$version   = '0.4.0'
$versionFile = Join-Path $packRoot 'VERSION'
if (Test-Path -LiteralPath $versionFile) {
    $version = (Get-Content -LiteralPath $versionFile -Raw).Trim()
}

function Write-Step([string]$Message) {
    Write-Host "[RU modpack] $Message"
}

function Get-SteamLibraries {
    $libs = New-Object System.Collections.Generic.List[string]
    $steam = $null
    try {
        $steam = (Get-ItemProperty -Path 'HKCU:\Software\Valve\Steam' -Name SteamPath -ErrorAction Stop).SteamPath
    } catch { }
    if (-not $steam) { $steam = 'C:\Program Files (x86)\Steam' }
    $steam = $steam -replace '/', '\'
    if (Test-Path -LiteralPath $steam) { $libs.Add($steam) }

    $vdf = Join-Path $steam 'steamapps\libraryfolders.vdf'
    if (Test-Path -LiteralPath $vdf) {
        $raw = Get-Content -LiteralPath $vdf -Raw
        foreach ($m in [regex]::Matches($raw, '"path"\s+"([^"]+)"')) {
            $p = $m.Groups[1].Value -replace '\\\\', '\' -replace '/', '\'
            if (Test-Path -LiteralPath $p) { $libs.Add($p) }
        }
    }
    return $libs | Select-Object -Unique
}

function Find-Game {
    $candidates = New-Object System.Collections.Generic.List[string]
    foreach ($lib in Get-SteamLibraries) {
        $common = Join-Path $lib 'steamapps\common'
        if (-not (Test-Path -LiteralPath $common)) { continue }
        $candidates.Add((Join-Path $common 'double side spy'))
        Get-ChildItem -LiteralPath $common -Directory -ErrorAction SilentlyContinue | ForEach-Object {
            $candidates.Add($_.FullName)
        }
    }
    $candidates.Add('G:\SteamLibrary\steamapps\common\double side spy')
    $candidates.Add('C:\Program Files (x86)\Steam\steamapps\common\double side spy')
    $candidates.Add('D:\SteamLibrary\steamapps\common\double side spy')

    foreach ($c in ($candidates | Select-Object -Unique)) {
        if (Test-Path -LiteralPath (Join-Path $c 'SpyAlliance.exe')) { return $c }
    }
    return $null
}

Write-Step "Spy Alliance RU Modpack $version"

if (-not $GamePath) {
    Write-Step 'Searching for the game...'
    $GamePath = Find-Game
}

if (-not $GamePath) {
    Write-Host ''
    Write-Host 'Game folder not found automatically.'
    Write-Host 'Enter the full path to the folder that contains SpyAlliance.exe.'
    $GamePath = Read-Host 'Game folder'
}

if (-not $GamePath) { throw 'No game folder specified.' }
$GamePath = $GamePath.Trim().Trim('"')
if (-not (Test-Path -LiteralPath $GamePath)) { throw "Folder not found: $GamePath" }
if (-not (Test-Path -LiteralPath (Join-Path $GamePath 'SpyAlliance.exe'))) {
    throw "SpyAlliance.exe not found in: $GamePath"
}

$appSrc = Join-Path $GamePath 'resources\app\src'
$playerPath = Join-Path $appSrc 'player.loader.js'
if (-not (Test-Path -LiteralPath $playerPath)) {
    throw "player.loader.js not found: $playerPath"
}
if (-not (Test-Path -LiteralPath (Join-Path $srcMod 'ru.js'))) { throw 'mod\ru.js is missing from the modpack.' }
if (-not (Test-Path -LiteralPath (Join-Path $srcMod 'ru-subs.js'))) { throw 'mod\ru-subs.js is missing from the modpack.' }
if (-not (Test-Path -LiteralPath $srcSubs)) { throw 'mod\subs is missing from the modpack.' }

$modDir = Join-Path $appSrc 'mod'
$subsDst = Join-Path $modDir 'subs'
$backupDir = Join-Path $modDir '_ru-modpack-backup'

Write-Step "Game: $GamePath"
Write-Step "Mode: $(if ($DryRun) { 'dry run' } else { 'install' })"

$subsFiles = @(Get-ChildItem -LiteralPath $srcSubs -Filter '*.json' -File -ErrorAction SilentlyContinue)
if ($subsFiles.Count -eq 0) { throw 'No subtitle JSON files found in mod\subs.' }
Write-Step "Subtitle files: $($subsFiles.Count)"

if ($DryRun) {
    Write-Step "Would copy ru.js and ru-subs.js to: $modDir"
    Write-Step "Would copy $($subsFiles.Count) subtitle files to: $subsDst"
    Write-Step "Would patch: $playerPath"
    Write-Step 'Dry run complete.'
    exit 0
}

foreach ($d in @($modDir, $subsDst, $backupDir)) {
    if (-not (Test-Path -LiteralPath $d)) {
        New-Item -ItemType Directory -Path $d -Force | Out-Null
    }
}

$previousFiles = @()
$previousManifest = Join-Path $modDir 'ru-modpack.json'
if (Test-Path -LiteralPath $previousManifest) {
    $previousFiles = @((Get-Content -LiteralPath $previousManifest -Raw | ConvertFrom-Json).files)
}

foreach ($f in @('ru.js', 'ru-subs.js')) {
    $existing = Join-Path $modDir $f
    $backup = Join-Path $backupDir $f
    if ($f -notin $previousFiles -and (Test-Path -LiteralPath $existing) -and -not (Test-Path -LiteralPath $backup)) {
        Copy-Item -LiteralPath $existing -Destination $backup -Force
    }
}

Copy-Item -LiteralPath (Join-Path $srcMod 'ru.js') -Destination (Join-Path $modDir 'ru.js') -Force
Copy-Item -LiteralPath (Join-Path $srcMod 'ru-subs.js') -Destination (Join-Path $modDir 'ru-subs.js') -Force

$installedFiles = @('ru.js', 'ru-subs.js')
foreach ($f in $subsFiles) {
    Copy-Item -LiteralPath $f.FullName -Destination (Join-Path $subsDst $f.Name) -Force
    $installedFiles += "subs\$($f.Name)"
}

$manifest = [ordered]@{
    name        = 'SpyAlliance RU Modpack'
    version     = $version
    installedAt = (Get-Date).ToString('o')
    gamePath    = $GamePath
    files       = $installedFiles
}
$manifestJson = $manifest | ConvertTo-Json -Depth 4
Set-Content -LiteralPath (Join-Path $modDir 'ru-modpack.json') -Value $manifestJson -Encoding UTF8
Set-Content -LiteralPath (Join-Path $scriptDir 'last-install.json') -Value $manifestJson -Encoding UTF8

$loaderText = Get-Content -LiteralPath $playerPath -Raw
$blockPatterns = @(
    '(?s)\r?\n?// RU-MODPACK-START.*?// RU-MODPACK-END\r?\n?',
    '(?s)\r?\n?// RU-MOD-START.*?// RU-MOD-END\r?\n?',
    '(?s)\r?\n?// RU-SUBS-START.*?// RU-SUBS-END\r?\n?'
)
foreach ($pattern in $blockPatterns) {
    $loaderText = [regex]::Replace($loaderText, $pattern, '')
}
$loaderText = $loaderText.TrimEnd()

$block = @'
// RU-MODPACK-START
try {
  const __ruPath = require('node:path');
  try { require(__ruPath.join(__dirname, './mod/ru.js')); } catch (e) { console.error('[RU UI]', e); }
  try { require(__ruPath.join(__dirname, './mod/ru-subs.js')); } catch (e) { console.error('[RU subs]', e); }
} catch (e) { console.error('[RU modpack]', e); }
// RU-MODPACK-END
'@

$loaderText = $loaderText + "`r`n`r`n" + $block + "`r`n"
Set-Content -LiteralPath $playerPath -Value $loaderText -Encoding UTF8

Write-Step 'Installed.'
Write-Step "Loader patched: $playerPath"
Write-Step 'Close the game before installing, then launch it normally.'
