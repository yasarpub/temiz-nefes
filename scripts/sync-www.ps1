$ErrorActionPreference = "Stop"

$ProjectRoot = Split-Path -Parent $PSScriptRoot
$WwwDir = Join-Path $ProjectRoot "www"

if (Test-Path $WwwDir) { Remove-Item -Recurse -Force $WwwDir }
New-Item -ItemType Directory -Force -Path $WwwDir | Out-Null

foreach ($f in @("index.html", "manifest.json", "firebase-messaging-sw.js")) {
    $src = Join-Path $ProjectRoot $f
    if (Test-Path $src) {
        Copy-Item $src (Join-Path $WwwDir $f) -Force
    }
}

foreach ($d in @("css", "js", "assets")) {
    $src = Join-Path $ProjectRoot $d
    if (Test-Path $src) {
        Copy-Item $src (Join-Path $WwwDir $d) -Recurse -Force
    }
}

Write-Host "Web dosyalari www/ klasorune senkronize edildi." -ForegroundColor Green
