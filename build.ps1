# Data Lovers Dashboard - builds the store packages into dist\
#   powershell -ExecutionPolicy Bypass -File build.ps1
# Chrome package: manifest.json as is.
# Firefox package: manifest.json plus Firefox-only keys (background script entry, add-on ID, data-collection
# declaration). Also unpacks dist\firefox\ for about:debugging > Load Temporary Add-on.
# Works in Windows PowerShell 5.1 and PowerShell 7.

$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$FIREFOX_ID = 'data-lovers-dashboard@flomza'
$FIREFOX_MIN = '142.0'   # first version (desktop 140, Android 142) that reads data_collection_permissions

$manifestText = [System.IO.File]::ReadAllText((Join-Path $PSScriptRoot 'manifest.json'))
$version = ($manifestText | ConvertFrom-Json).version

# files that go into both packages (zip entry names always use forward slashes)
$files = @('background.js', 'dashboard.css')
$files += Get-ChildItem -Path $PSScriptRoot -Filter 'ccd-*.js' | Sort-Object Name | ForEach-Object { $_.Name }
$files += Get-ChildItem -Path (Join-Path $PSScriptRoot 'icons') -Filter '*.png' | Sort-Object Name | ForEach-Object { 'icons/' + $_.Name }

# Firefox manifest: same JSON plus the extra keys
$ff = $manifestText | ConvertFrom-Json
$ff.background | Add-Member -NotePropertyName 'scripts' -NotePropertyValue @('background.js') -Force
$gecko = [ordered]@{
  id = $FIREFOX_ID
  strict_min_version = $FIREFOX_MIN
  data_collection_permissions = [ordered]@{ required = @('none') }
}
$ff | Add-Member -NotePropertyName 'browser_specific_settings' -NotePropertyValue ([ordered]@{ gecko = $gecko }) -Force
$ffText = $ff | ConvertTo-Json -Depth 20

$dist = Join-Path $PSScriptRoot 'dist'
New-Item -ItemType Directory -Force -Path $dist | Out-Null
$utf8 = New-Object System.Text.UTF8Encoding($false)

function New-Package([string]$zipPath, [string]$manifestJson) {
  if (Test-Path -LiteralPath $zipPath) { Remove-Item -LiteralPath $zipPath -Force }
  $zip = [System.IO.Compression.ZipFile]::Open($zipPath, [System.IO.Compression.ZipArchiveMode]::Create)
  try {
    $entry = $zip.CreateEntry('manifest.json')
    $w = New-Object System.IO.StreamWriter($entry.Open(), $utf8)
    $w.Write($manifestJson)
    $w.Close()
    foreach ($f in $files) {
      $src = Join-Path $PSScriptRoot ($f -replace '/', [System.IO.Path]::DirectorySeparatorChar)
      [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $src, $f) | Out-Null
    }
  } finally { $zip.Dispose() }
  Write-Host "Built $zipPath"
}

New-Package (Join-Path $dist "data-lovers-dashboard-chrome-$version.zip") $manifestText
New-Package (Join-Path $dist "data-lovers-dashboard-firefox-$version.zip") $ffText

# unpacked Firefox copy for testing (about:debugging > Load Temporary Add-on > dist\firefox\manifest.json)
$ffDir = Join-Path $dist 'firefox'
if (Test-Path -LiteralPath $ffDir) { Remove-Item -LiteralPath $ffDir -Recurse -Force }
New-Item -ItemType Directory -Force -Path (Join-Path $ffDir 'icons') | Out-Null
[System.IO.File]::WriteAllText((Join-Path $ffDir 'manifest.json'), $ffText, $utf8)
foreach ($f in $files) {
  $rel = $f -replace '/', [System.IO.Path]::DirectorySeparatorChar
  Copy-Item -LiteralPath (Join-Path $PSScriptRoot $rel) -Destination (Join-Path $ffDir $rel)
}
Write-Host "Unpacked Firefox copy in $ffDir"
