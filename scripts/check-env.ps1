# check-env.ps1 - TPulse 환경 진단
Write-Host "== TPulse check-env ==" -ForegroundColor Cyan
try { java -version 2>&1 | Out-String | Write-Host } catch { Write-Host "java 없음" -ForegroundColor Red }
Write-Host "JAVA_HOME: $env:JAVA_HOME"
$sdk = $env:ANDROID_SDK_ROOT; if (-not $sdk) { $sdk = $env:ANDROID_HOME }
$localFile = ".local\sdk-path.txt"
if ((-not $sdk) -and (Test-Path $localFile)) { $sdk = (Get-Content $localFile -Raw).Trim(); Write-Host "저장된 SDK 경로(.local/sdk-path.txt): $sdk" }
if (-not $sdk) { $sdk = "$env:LOCALAPPDATA\Android\Sdk"; Write-Host "환경변수/저장값 없음 -> 기본값으로 표시: $sdk" }
Write-Host "SDK 경로(추정): $sdk"
foreach ($api in @("android-34","android-35","android-36")) { Write-Host "  $api : $(if (Test-Path "$sdk\platforms\$api") { '있음' } else { '없음' })" }
if (Test-Path "android\variables.gradle") { Get-Content "android\variables.gradle" | Select-String -Pattern "SdkVersion" } else { Write-Host "android/variables.gradle 없음 -> setup-env.ps1로 cap add 필요" -ForegroundColor Yellow }
Write-Host "android/ 있음: $(Test-Path 'android')"
