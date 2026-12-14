# Archive — 구 PWA / GitHub Pages README

> 참고용 보관본. 현재 흐름은 루트 README.md (APK 전용)를 따른다. GitHub Pages / prices.json / GitHub Actions 흐름은 SPEC v1.4에서 폐기되었다.

---

# TPulse — v1.4 (Capacitor APK)

SPEC.md v1.4이 source of truth. GitHub Pages / prices.json / GitHub Actions 흐름은 폐기. 실사용은 APK(직접 설치), DB는 앱 안 SQLite, 현재가는 앱 안에서 직접 가져오기(앱 열 때 + [현재가 업데이트] 버튼만, 백그라운드 갱신 없음). 웹에서 열 때는 localStorage 폴백 + ./prices.json 폴백(개발/확인용).

## APK 빌드 (처음 한 번)

```powershell
npm install
npm run build
npx cap add android
npx cap sync android
# Android Studio에서 Run, 또는 ./gradlew assembleDebug 로 APK 생성
```

## 이번 작업에서 바뀐 것

- SPEC v1.4 최소 diff: Capacitor 1순위, SQLite, 직접 현재가, 종목 추가 규칙, TP 이력 append-only 유지
- `capacitor.config.ts` (appId com.tpulse.app, webDir dist)
- `src/db.ts` (SQLite, 웹은 localStorage 폴백)
- `src/prices.ts` (APK 직접 네이버 polling 호출, 웹은 prices.json 폴백, CP949 폴백 유지)
- `src/App.tsx`: 종목 추가 UI(+ 종목 추가 바텀시트/폼, 검색+직접입력, TP 없는 종목은 TP 없음 표시, TP 없는 행 탭=첫 TP 추가), 현재가 갱신을 fetchPriceOne으로 교체
- `package.json`: @capacitor/core, @capacitor/cli, @capacitor/android, @capacitor-community/sqlite 추가

> 주의: 이 환경에서는 Android SDK / npm install이 없어 APK 빌드까지 검증하지 못했다. 위 APK 빌드 순서로 로컬에서 확인해야 한다.

---

# TPulse PWA

SPEC.md가 single source of truth (v1.3.3).

## 개발

```bash
npm install
npm run dev
```

## 빌드 / 배포

```bash
npm run build
npm run preview
```

`dist/`를 GitHub Pages / Cloudflare Pages 등 정적 호스팅에 올리면 된다.

## 현재가 갱신 (GitHub Actions → prices.json)

- `data/stocks.json`에 관심종목만 관리
- Actions가 평일 KST 08:30 / 16:00에 `scripts/fetch_prices.py` 실행 → `public/prices.json` 커밋
- PWA는 앱 열 때 + [현재가 업데이트] 누를 때 `prices.json`만 fetch. 실패 시 마지막 저장값 유지.

## PWA 배포 (GitHub Pages)

처음 한 번만 하는 설정과, 그 뒤로는 push만 하면 되는 흐름이다.

### 처음 한 번만: Pages 설정

1. GitHub 레포 → **Settings → Pages**
2. **Build and deployment → Source**를 **GitHub Actions**로 바꾼다 (Deploy from a branch가 아니어야 한다)
3. 저장. 이 설정이 안 돼 있으면 워크플로우가 성공해도 페이지가 안 뜬다.

### 배포 흐름 (평상시)

```
push main → Deploy PWA 워크플로우 → npm install → npm run build → dist를 Pages에 배포
```

별도로 배포 명령을 칠 필요 없다. `main`에 push하면 자동으로 배포된다.

배포 주소: `https://<깃허브ID>.github.io/tpulse/`

### 왜 이렇게 바꿨는지 (이전에 실패했던 지점)

- **`npm ci` → `npm install`**: 레포에 `package-lock.json`이 없어서 `npm ci`는 `Dependencies lock file is not found`로 바로 실패한다. lock이 생기면 `npm ci`로 바꿔도 된다.
- **Node 20 → 24**: Node 20은 deprecated라 액션들이 Node 24에서 강제 실행된다는 경고가 뜬다.
- **`vite.config.ts`에 `base: './'` 추가**: Pages 프로젝트 사이트는 `/tpulse/` 아래에서 서빙되는데, base가 `/`면 JS/CSS를 `/assets/...`로 요청해서 404가 된다.
- **아이콘 파일 추가**: `public/icon-192.png`, `public/icon-512.png`가 없으면 manifest가 가리키는 아이콘이 404라 PWA 설치가 깨진다.

### 로컬에서 lock 파일 만들기 (권장, 한 번만)

워크플로우가 매번 `npm install`을 해도 되지만, lock이 있으면 빌드가 재현 가능해진다.

```powershell
npm install
git add package-lock.json
git commit -m "chore: add package-lock.json"
git push
```

그 뒤에는 `.github/workflows/deploy.yml`의 `npm install`을 `npm ci`로 바꿔도 된다. 바꾸기 전에는 Actions → Deploy PWA가 초록불인지 먼저 확인한다.

### 배포 확인 순서

1. push 후 Actions → **Deploy PWA** 초록불 확인
2. `https://<깃허브ID>.github.io/tpulse/` 접속 → 화면이 뜨는지 확인
3. 개발자도구 Network에서 JS/CSS가 404가 아닌지 확인
4. 폰에서 접속 → 브라우저 메뉴 **홈 화면에 추가** → 아이콘이 뜨는지 확인
5. **[현재가 업데이트]** 눌러서 `prices.json`이 반영되는지 확인

### prices.json과 배포의 관계

- `prices.json`은 `public/`에 있어서 빌드 시 `dist/`로 복사된다. 그래서 PWA는 같은 주소에서 `prices.json`을 받는다.
- `Update prices.json` 워크플로우가 `prices.json`을 커밋하면 그 커밋이 다시 **Deploy PWA**를 트리거하니, 가격 갱신만으로도 재배포된다.
- 단, `Update prices.json`이 실패하면(예: 네이버 인코딩 문제) 빈 파일이 커밋되지 않으니 배포도 빈 파일로 안 된다.

## 테스트 — push 전에 로컬에서 먼저

push해서 Actions에서 테스트하지 않는다. 아래 순서대로 로컬에서 확인한다.

### 1. 로컬 mock 테스트 (필수, 가장 먼저)

진짜 네이버를 치지 않고, 가짜 네이버 서버(CP949 인코딩 + 한글 종목명 응답)를 띄워 스크립트 전체 경로를 검증한다. 끝나면 실제 `prices.json`은 원래대로 복원되니 mock 가격이 레포에 남지 않는다.

```powershell
python scripts/test_prices_local.py
```

통과 기준:

```
OK 000660 512000
OK 005930 512000
OK 207940 512000
OK 035420 512000
OK 005380 512000
LOCAL TEST PASS: 5/5 prices from mock server
```

실패하면 여기서 멈추고, push하지 않는다.

### 2. 진짜 네이버로 확인 (push 없이)

네이버 응답 형식 / 인코딩이 바뀌었는지 직접 확인하는 단계다. `public/prices.json`이 실제로 갱신되니, 확인 후에는 커밋하지 않거나 원래 파일로 되돌린다.

```powershell
python scripts/fetch_prices.py
```

- `OK 000660 <가격>` 처럼 나오면 정상
- `FAIL 000660: ...` 가 나오면 그 한 줄이 원인이다. 예:
  - `'utf-8' codec can't decode byte 0xc7 ...` → 인코딩 문제 (CP949 폴백이 있는지 확인할 것)
  - `HTTP Error 403 / 404` → 네이버가 엔드포인트를 막거나 형식이 바뀐 것
  - `KeyError: 'result'` → 응답은 오는데 구조가 다른 것
- `FAIL: 0 prices fetched` 가 나오면 빈 파일을 절대 쓰지 않고 기존 `prices.json`을 그대로 둔다. 이 상태에서 push해도 빈 파일이 커밋되지 않는다.

### 3. Actions 수동 실행 (로컬 통과 후에만)

1. push
2. GitHub → Actions → **Update prices.json** → **Run workflow**
3. `public/prices.json`에 `prices` 5건이 채워졌는지 확인
4. **Deploy PWA**도 따라 돌았는지 확인

### 4. PWA에서 확인

폰에서 PWA 새로고침 → **[현재가 업데이트]** → 예시 가격이 아니라 오늘 가격으로 바뀌는지 확인.

## 문제 해결 (자주 나온 실패)

| 증상 | 원인 | 고치는 곳 |
|---|---|---|
| `SyntaxError: Non-UTF-8 code ...` | `fetch_prices.py`에 한글 주석/문자열이 있고 인코딩이 안 맞음 | 스크립트는 순수 ASCII로만 유지. 한글 넣지 않기 |
| `prices.json`이 `{"prices": []}` | 전 종목 실패인데 빈 파일을 써버림 | 0건이면 파일 작성 금지 (현재 동작) |
| `'utf-8' codec can't decode byte 0xc7 ...` | 네이버 응답이 CP949/EUC-KR | UTF-8 실패 시 CP949로 다시 디코딩 (현재 동작) |
| `data/stocks.json` 없음 | 스크립트 입력 파일 누락 | `data/stocks.json`이 전제조건. 없으면 중단하고 기존 파일 보존 |

## 백업

앱 안 [백업(JSON)] / [복원] 사용. 파일명 `tpulse-backup-YYYY-MM-DD.json`
