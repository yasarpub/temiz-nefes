@echo off
chcp 65001 >nul
echo.
echo  Dunya Icin Temiz Nefes (Topluluk) - Android APK Derleyici baslatiliyor...
echo.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\build-apk.ps1"
if errorlevel 1 (
  echo.
  echo  [HATA] APK derleme sirasinda bir sorun olustu.
  pause
  exit /b 1
)
echo.
echo  APK basariyla uretildi: dist\TemizNefesTopluluk.apk
pause
