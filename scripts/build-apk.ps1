# build-apk.ps1 - TPulse 평상시 APK 빌드 (A안)
$ErrorActionPreference = "Stop"
$Root = $PSScriptRoot | Split-Path -Parent
Set-Location $Root
Write-Host "== TPulse build-apk ==" -ForegroundColor Cyan
if (-not (Test-Path "android")) { Write-Host "android/가 없습니다. 먼저 .\scripts\setup-env.ps1 을 실행하세요." -ForegroundColor Red; exit 1 }
npm run build
npx cap sync android
Set-Location "android"
.\gradlew assembleDebug
Set-Location $Root
$apk = "android\app\build\outputs\apk\debug\app-debug.apk"
if (Test-Path $apk) { Write-Host "빌드 성공: $apk" -ForegroundColor Green } else { Write-Host "APK를 찾을 수 없습니다: $apk" -ForegroundColor Red; exit 1 }
