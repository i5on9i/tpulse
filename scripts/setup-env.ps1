# setup-env.ps1 - TPulse 처음 한 번 설정 (A안)
$ErrorActionPreference = "Stop"
$Root = $PSScriptRoot | Split-Path -Parent
Set-Location $Root

function Resolve-SdkPath {
  # 우선순위: 1) 환경변수 2) .local/sdk-path.txt (git에 안 들어감) 3) 자주 쓰는 경로 자동탐색 4) 직접 입력받아 저장
  foreach ($v in @($env:ANDROID_SDK_ROOT, $env:ANDROID_HOME)) {
    if ($v -and (Test-Path "$v\platforms\android-35")) { return $v }
  }
  $localFile = Join-Path $Root ".local\sdk-path.txt"
  if (Test-Path $localFile) {
    $saved = (Get-Content $localFile -Raw).Trim()
    if ($saved -and (Test-Path "$saved\platforms\android-35")) { Write-Host "저장된 SDK 경로 사용: $saved"; return $saved }
    if ($saved -and (Test-Path $saved)) { Write-Host "저장된 SDK 경로 사용 (35 미확인): $saved"; return $saved }
  }
  $candidates = @(
    "D:\a\apps\Android",
    "$env:LOCALAPPDATA\Android\Sdk",
    "D:\Android\Sdk",
    "C:\Android\Sdk",
    "$env:USERPROFILE\Android\Sdk"
  )
  foreach ($c in $candidates) {
    if ($c -and (Test-Path "$c\platforms\android-35")) { Write-Host "자동 탐색된 SDK 경로: $c"; return $c }
  }
  Write-Host ""
  Write-Host "Android SDK 35를 찾을 수 없습니다." -ForegroundColor Yellow
  Write-Host "예: D:\a\apps\Android\SDK  (platforms\android-35 폴더가 있는 곳)"
  Write-Host "한 번만 입력하면 .local\sdk-path.txt에 저장되고 다음부터는 안 물어봅니다. (git에 안 들어감)"
  Write-Host "또는 영구 설정: setx ANDROID_SDK_ROOT `"D:\a\apps\Android\SDK`"  후 PowerShell 다시 열기"
  $input = Read-Host "Android SDK 경로 입력"
  if (-not $input -or -not (Test-Path $input)) { Write-Host "경로가 없습니다: $input" -ForegroundColor Red; return $null }
  New-Item -ItemType Directory -Force -Path (Split-Path $localFile) | Out-Null
  Set-Content -Path $localFile -Value $input.Trim()
  Write-Host "저장됨: $localFile"
  return $input.Trim()
}

Write-Host "== TPulse setup-env (A안) ==" -ForegroundColor Cyan
try { node --version; npm --version } catch { Write-Host "Node.js가 없습니다. Node LTS를 설치하세요." -ForegroundColor Red; exit 1 }
npm install
$javaVer = (& java -version 2>&1 | Out-String)
Write-Host "Java: $javaVer"
if ($javaVer -notmatch '"21\.') { Write-Host "JDK 21이 아닙니다. Temurin 21 LTS를 설치하고 JAVA_HOME을 JDK 21로 잡으세요." -ForegroundColor Red; Write-Host "현재 JAVA_HOME: $env:JAVA_HOME"; exit 1 }
$sdk = Resolve-SdkPath
if (-not $sdk) { exit 1 }
$env:ANDROID_SDK_ROOT = $sdk
$env:ANDROID_HOME = $sdk
Write-Host "Android SDK: $sdk"
if (-not (Test-Path "$sdk\platforms\android-35")) { Write-Host "SDK Platform 35(API 35)가 없습니다. SDK Manager에서 Android 15 (API 35)를 설치하세요." -ForegroundColor Yellow; exit 1 }

if (-not (Test-Path "android")) { Write-Host "android/ 없음 -> npx cap add android 실행" -ForegroundColor Yellow; npx cap add android } else { Write-Host "android/ 있음 - cap add 건너뜀" }
npx cap sync android
Write-Host "setup 완료. 다음: .\scripts\build-apk.ps1" -ForegroundColor Green
