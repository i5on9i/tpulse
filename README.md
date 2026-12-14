# TPulse — v1.4.1 (Capacitor APK, A안)

SPEC.md v1.4.1이 source of truth. 실사용은 APK(직접 설치), DB는 앱 안 SQLite, 현재가는 앱 안에서 직접 가져오기(앱 열 때 + [현재가 업데이트] 버튼만, 백그라운드 갱신 없음).

GitHub Pages / prices.json / GitHub Actions 흐름은 폐기. 옛날 PWA 내용은 `docs/archive/README-pwa-legacy.md`에, 구 Actions 스크립트는 `docs/archive/legacy-actions/`에 보관만 해둠.

## 핵심 규칙 (A안)

- `android/`는 git에 넣지 않는다. Capacitor 생성물이다.
- 새로 받으면 `setup-env.ps1`이 `android/`가 없을 때 `npx cap add android`로 만든다.
- `android/` 안 Java/Kotlin 파일은 직접 수정하지 않는다. 네이티브 기능은 플러그인으로 해결한다.
- `variables.gradle`은 Capacitor 기본값(compileSdk / targetSdk = 35) 유지. SDK가 없으면 SDK 35를 설치한다.

## 폴더 구분

- `scripts/*.ps1` — 로컬 Windows 빌드용. 이게 전부다. `scripts/` 안에 `windows/` 같은 하위 폴더 없음.
- `docs/archive/legacy-actions/*.py` — 구 Actions용, 실행하지 않음.

## SDK 경로 (사람마다 다름 — 하드코딩 안 함)

`setup-env.ps1`은 SDK를 이 순서로 찾는다:

1. `ANDROID_SDK_ROOT` / `ANDROID_HOME` 환경변수
2. `.local/sdk-path.txt` (이 repo에만 저장, git에 안 들어감)
3. 자주 쓰는 경로 자동 탐색: `D:\a\apps\Android`, `%LOCALAPPDATA%\Android\Sdk`, `D:\Android\Sdk` 등
4. 못 찾으면 직접 입력받아 `.local/sdk-path.txt`에 저장

한 번만 해두면 되는 방법 (권장):

```powershell
setx ANDROID_SDK_ROOT "D:\a\apps\Android"
# PowerShell 다시 열기
```

예시로 적힌 `D:\a\apps\Android`는 이 PC 기준이고, 다른 사람은 자기 경로를 쓰면 된다. 스크립트는 그 경로 안에 `platforms\android-35`가 있는지까지 확인한다.

## 처음 한 번 (새 클론)

```powershell
.\scripts\setup-env.ps1
```

1. Node / npm 확인, 2. `npm install`, 3. JDK 21 확인, 4. Android SDK 35 확인, 5. `android/`가 없으면 `npx cap add android`, 6. `npx cap sync android`

## 평상시 빌드 (APK)

```powershell
.\scripts\build-apk.ps1
```

순서: `npm run build` → `npx cap sync android` → `gradlew assembleDebug`
APK: `android\app\build\outputs\apk\debug\app-debug.apk` — 폰으로 옮겨서 설치.

## 안 될 때 진단

```powershell
.\scripts\check-env.ps1
```

## 자주 나온 실패

| 증상 | 원인 | 고치는 곳 |
|---|---|---|
| `invalid source release: 21` | Java가 21이 아님 (27은 AGP 8.7.2와 안 맞음) | JDK 21 설치 후 `JAVA_HOME`을 JDK 21로 |
| `SDK Platform 35` 없음 | SDK 35 미설치 | SDK Manager에서 Android 15 (API 35) 설치 |
| `android/`가 없음 | A안이라 git에 없음 | `setup-env.ps1`이 `cap add android`로 생성 |

## 백업

앱 안 [백업(JSON)] / [복원] 사용. 파일명 `tpulse-backup-YYYY-MM-DD.json`
