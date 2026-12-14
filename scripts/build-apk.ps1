param(
    [string]$SdkRoot = "",
    [string]$JdkHome = ""
)

$ErrorActionPreference = "Stop"

$ProjectRoot = Split-Path -Parent $PSScriptRoot
$WwwDir = Join-Path $ProjectRoot "www"
$AndroidDir = Join-Path $ProjectRoot "android-webview"
$BuildDir = Join-Path $AndroidDir "build"
$DistDir = Join-Path $ProjectRoot "dist"
$OutApk = Join-Path $DistDir "TemizNefesTopluluk.apk"

Write-Host "=== Dunya Icin Temiz Nefes Topluluk - Android APK Derleyici ===" -ForegroundColor Cyan

# 1. Android SDK bul
if (-not $SdkRoot) {
    $candidates = @(@(
        $env:ANDROID_HOME,
        $env:ANDROID_SDK_ROOT,
        (Join-Path $env:LOCALAPPDATA "Android\Sdk")
    ) | Where-Object { $_ -and (Test-Path $_) })
    if ($candidates.Count -eq 0) {
        throw "Android SDK bulunamadi. ANDROID_HOME ayarlayin veya Android Studio SDK kurun."
    }
    $SdkRoot = $candidates[0]
}

# 2. JDK 17/21 bul
if (-not $JdkHome) {
    $jdkCandidates = @(@(
        "C:\Program Files\Android\Android Studio\jbr",
        $env:JAVA_HOME
    ) | Where-Object { $_ -and (Test-Path (Join-Path $_ "bin\javac.exe")) })
    if ($jdkCandidates.Count -eq 0) {
        throw "JDK (javac.exe) bulunamadi. Android Studio JBR veya JDK 17+ kurulu olmali."
    }
    $JdkHome = $jdkCandidates[0]
}

$pyCmd = Get-Command python -ErrorAction SilentlyContinue
if (-not $pyCmd) {
    throw "Python bulunamadi (APK asset paketleme icin gerekli)."
}

$Javac = Join-Path $JdkHome "bin\javac.exe"
$Keytool = Join-Path $JdkHome "bin\keytool.exe"
$env:JAVA_HOME = $JdkHome
$env:PATH = "$(Join-Path $JdkHome 'bin');$env:PATH"

$btRoot = Join-Path $SdkRoot "build-tools"
$btDirs = Get-ChildItem $btRoot -Directory | Sort-Object Name -Descending
$BuildTools = $null
foreach ($d in $btDirs) {
    if ((Test-Path (Join-Path $d.FullName "aapt2.exe")) -and
        (Test-Path (Join-Path $d.FullName "d8.bat")) -and
        (Test-Path (Join-Path $d.FullName "zipalign.exe")) -and
        (Test-Path (Join-Path $d.FullName "apksigner.bat"))) {
        $BuildTools = $d.FullName
        break
    }
}
if (-not $BuildTools) {
    throw "Uygun Android build-tools surumu bulunamadi ($btRoot)."
}

$platRoot = Join-Path $SdkRoot "platforms"
$AndroidJar = Join-Path $platRoot "android-35\android.jar"
if (-not (Test-Path $AndroidJar)) {
    $platDirs = Get-ChildItem $platRoot -Directory | Sort-Object Name -Descending
    foreach ($p in $platDirs) {
        $jar = Join-Path $p.FullName "android.jar"
        if (Test-Path $jar) { $AndroidJar = $jar; break }
    }
}
if (-not (Test-Path $AndroidJar)) {
    throw "android.jar bulunamadi ($platRoot)."
}

$Aapt2 = Join-Path $BuildTools "aapt2.exe"
$D8 = Join-Path $BuildTools "d8.bat"
$Zipalign = Join-Path $BuildTools "zipalign.exe"
$Apksigner = Join-Path $BuildTools "apksigner.bat"

Write-Host "SDK        : $SdkRoot"
Write-Host "BuildTools : $BuildTools"
Write-Host "Platform   : $AndroidJar"
Write-Host "JDK        : $JdkHome"

# 3. Ikonlari uret
$sampleIcon = Join-Path $AndroidDir "res\mipmap-xxxhdpi\ic_launcher.png"
if (-not (Test-Path $sampleIcon)) {
    Write-Host "[1/7] Launcher ve PWA ikonlari uretiliyor..." -ForegroundColor Yellow
    & python (Join-Path $ProjectRoot "scripts\generate-icons.py")
    if ($LASTEXITCODE -ne 0) { throw "Ikon uretimi basarisiz." }
}

# 4. Web dosyalarini www/ klasorune senkronize et
Write-Host "[2/7] Web dosyalari www/ klasorune senkronize ediliyor..." -ForegroundColor Yellow
& powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $PSScriptRoot "sync-www.ps1")
if ($LASTEXITCODE -ne 0) { throw "www senkronizasyonu basarisiz." }

if (Test-Path $BuildDir) { Remove-Item -Recurse -Force $BuildDir }
New-Item -ItemType Directory -Force -Path (Join-Path $BuildDir "res-compiled") | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $BuildDir "gen") | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $BuildDir "classes") | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $BuildDir "dex") | Out-Null
New-Item -ItemType Directory -Force -Path $DistDir | Out-Null

# 5. Kaynaklari derle (aapt2)
Write-Host "[3/7] Android kaynaklari (res) derleniyor..." -ForegroundColor Yellow
$resCompiledZip = Join-Path $BuildDir "res-compiled\resources.zip"
& $Aapt2 compile --dir (Join-Path $AndroidDir "res") -o $resCompiledZip
if ($LASTEXITCODE -ne 0) { throw "aapt2 compile basarisiz." }

$baseApk = Join-Path $BuildDir "base.apk"
& $Aapt2 link `
    -I $AndroidJar `
    --manifest (Join-Path $AndroidDir "AndroidManifest.xml") `
    --java (Join-Path $BuildDir "gen") `
    -o $baseApk `
    $resCompiledZip
if ($LASTEXITCODE -ne 0) { throw "aapt2 link basarisiz." }

# 6. Java derle -> DEX
Write-Host "[4/7] Java WebView kabugu derleniyor..." -ForegroundColor Yellow
$javaFiles = @(Get-ChildItem -Recurse -Filter "*.java" (Join-Path $AndroidDir "src"), (Join-Path $BuildDir "gen") | ForEach-Object { $_.FullName })
& $Javac --release 11 -classpath $AndroidJar -d (Join-Path $BuildDir "classes") @javaFiles
if ($LASTEXITCODE -ne 0) { throw "javac derlemesi basarisiz." }

Write-Host "[5/7] DEX (classes.dex) olusturuluyor..." -ForegroundColor Yellow
$classFiles = @(Get-ChildItem -Recurse -Filter "*.class" (Join-Path $BuildDir "classes") | ForEach-Object { $_.FullName })
& $D8 --min-api 24 --lib $AndroidJar --output (Join-Path $BuildDir "dex") @classFiles
if ($LASTEXITCODE -ne 0) { throw "d8 donusumu basarisiz." }

# 7. Asset paketle, zipalign, imzala
Write-Host "[6/7] APK POSIX yollar ile paketleniyor, hizalaniyor ve imzalaniyor..." -ForegroundColor Yellow
& python (Join-Path $ProjectRoot "scripts\pack-apk-assets.py") $baseApk (Join-Path $BuildDir "dex\classes.dex") $WwwDir
if ($LASTEXITCODE -ne 0) { throw "APK asset paketleme basarisiz." }

$alignedApk = Join-Path $BuildDir "aligned.apk"
& $Zipalign -f -p 4 $baseApk $alignedApk
if ($LASTEXITCODE -ne 0) { throw "zipalign basarisiz." }

$keystore = Join-Path $AndroidDir "debug.keystore"
if (-not (Test-Path $keystore)) {
    & $Keytool -genkeypair -v `
        -keystore $keystore `
        -storepass android `
        -alias androiddebugkey `
        -keypass android `
        -keyalg RSA `
        -keysize 2048 `
        -validity 10000 `
        -dname "CN=Temiz Nefes Topluluk, O=Community, C=TR"
    if ($LASTEXITCODE -ne 0) { throw "keytool ile debug keystore olusturulamadi." }
}

& $Apksigner sign `
    --ks $keystore `
    --ks-pass pass:android `
    --key-pass pass:android `
    --ks-key-alias androiddebugkey `
    --out $OutApk `
    $alignedApk
if ($LASTEXITCODE -ne 0) { throw "apksigner imzalama basarisiz." }

Write-Host "[7/7] APK imzasi, hizalamasi ve POSIX asset yollari dogrulaniyor..." -ForegroundColor Yellow
& $Apksigner verify --verbose $OutApk
if ($LASTEXITCODE -ne 0) { throw "APK imza dogrulamasi basarisiz." }

& $Zipalign -c -v 4 $OutApk | Out-Null
if ($LASTEXITCODE -ne 0) { throw "APK zipalign dogrulamasi basarisiz." }

$sizeKb = [math]::Round((Get-Item $OutApk).Length / 1KB, 1)
Write-Host ""
Write-Host "BASARILI! Imzali Android APK hazir (v1.0.0):" -ForegroundColor Green
Write-Host "  $OutApk ($sizeKb KB)" -ForegroundColor Green
