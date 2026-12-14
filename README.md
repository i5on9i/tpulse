# TPulse PWA

SPEC.md가 single source of truth (SPEC v1.3, 2026-12-14).
README는 SPEC이 아니라 현재 파일 기준으로 정리한 실행 / 배포 / 테스트 안내다.
SPEC과 코드가 다르면 SPEC을 따르고, 그 차이는 아래 "현재 구현과 SPEC의 차이"에 적는다.

## 이 앱이 하는 일 (현재 파일 기준)

- 폰 390px 기준, 라이트 모드 한 화면 스캔 UI (`src/App.tsx`, `src/styles.css`)
- 상단 대표 종목(Hero) 1개: 기본값 SK하이닉스(000660)
  - 현재가, 전일 대비(금액 + %), 컨센서스, 상승여력 표시
  - 컨센서스는 **중앙값(median)** 으로 계산한다
- 목표가 분포: 대표 종목 기준 저 / 중앙 / 고, 현재가 마커, 증권사별 점 + 칩
  - 칩 형식: `증권사 목표가 · MM/DD` (날짜는 `.bignum`으로 큼직하게)
  - 점 / 칩 탭하면 해당 증권사만 강조(테두리 + 확대), 나머지는 opacity 0.25
  - 같은 것을 다시 탭하면 선택 해제
- 관심 종목 리스트: 대표 종목을 제외하고 표시, 행 탭하면 대표 종목과 자리 바꿈
  - 각 행: 종목명 + 코드 + 최근 날짜, 현재가 + 상승여력, 미니 분포 바, 증권사별 칩 여러 개
- TP 추가: 폼 입력(종목 / 증권사 / 목표가 / 날짜 / 출처 URL 선택)
  - 같은 증권사 TP를 다시 저장해도 덮어쓰지 않고 이력으로 추가한다
- CSV 가져오기: `데이터` 카드 textarea에 붙여넣기
  - 형식: `코드,종목명,증권사,목표가,날짜,출처`
  - 없는 종목은 현재가 0으로 새로 만든다
- 백업 / 복원 / 내보내기: `데이터` 카드
  - 백업(JSON): `tpulse-backup-YYYY-MM-DD.json` — 종목 + TP + 대표 종목 포함
  - CSV 내보내기: `tpulse-tp.csv` — TP 목록만
  - 복원(JSON): 파일 선택 시 현재 데이터를 덮어쓴다 (합치기 모드 없음, 아래 차이 참조)

## 저장 방식 (현재 구현)

- **IndexedDB / Dexie.js가 아니라 `localStorage`를 쓴다.**
  - 키: `tpulse-stocks`, `tpulse-tps`, `tpulse-hero`
  - 처음 열면 `src/App.tsx`의 SEED_STOCKS / SEED_TP 예시 데이터로 시작한다
  - 브라우저 사이트 데이터를 지우면 로컬 저장값도 날아간다. 주기적으로 [백업(JSON)]을 쓸 것
- `data/stocks.json`은 PWA 런타임 저장소가 아니다. `scripts/fetch_prices.py`가
  현재가를 가져올 대상 종목 목록으로만 쓴다. 현재 5종목:
  000660 SK하이닉스, 005930 삼성전자, 207940 삼성바이오로직스,
  035420 NAVER, 005380 현대차

## 개발

```powershell
npm install
npm run dev
```

## 빌드 / 배포

```powershell
npm run build
npm run preview
```

`dist/`를 정적 호스팅에 올리면 된다. PWA 자체는 백엔드 없이 동작한다.

## 현재가 갱신 (GitHub Actions → prices.json)

흐름:

```
data/stocks.json (대상 5종목)
  → Update prices.json 워크플로우가 scripts/fetch_prices.py 실행
  → public/prices.json 생성 / 갱신 후 커밋
  → 그 커밋이 Deploy PWA를 다시 트리거 → dist에 prices.json 포함되어 배포
PWA는 앱 열 때 + [현재가 업데이트] 누를 때 ./prices.json만 fetch
```

- PWA가 네이버를 직접 긁지 않는다 (CORS / 차단 회피, SPEC 7.2)
- `scripts/fetch_prices.py` 소스: 네이버 금융 polling API
  (`polling.finance.naver.com/api/realtime?query=SERVICE_ITEM:<코드>`)
  - 응답 파싱: `result.areas[0].datas[0]`의 `nv`(현재가), `cv`(전일 대비),
    `cr`(등락률)
  - 네이버 응답이 UTF-8이 아닐 수 있어 UTF-8 실패 시 CP949로 다시 디코딩한다
  - 종목별 실패 시: 그 종목은 기존 `public/prices.json`의 마지막 저장값을 유지하고
    `KEEP <코드>`를 찍는다. 전체가 0건이면 파일을 쓰지 않고 기존 파일을 그대로 둔다
  - `data/stocks.json`이 없으면 중단하고 기존 파일을 건드리지 않는다
- `prices.json` 형식 (SPEC 7.2와 동일):

```json
{"generatedAt":"2026-12-14 16:00","source":"naver-finance-polling","prices":[{"code":"000660","name":"SK하이닉스","currentPrice":512000,"change":12000,"changeRate":2.4,"updatedAt":"2026-12-14 16:00"}]}
```

- 갱신 빈도 (`.github/workflows/prices.yml`, UTC cron):
  - `0 7 * * 1-5` = KST 평일 16:00
  - `30 23 * * 0-4` = KST 평일 08:30
  - 수동 실행도 가능 (workflow_dispatch)

## PWA 배포 (GitHub Pages)

처음 한 번만 하는 설정과, 그 뒤로는 push만 하면 되는 흐름이다.

### 처음 한 번만: Pages 설정

1. GitHub 레포 → **Settings → Pages**
2. **Build and deployment → Source**를 **GitHub Actions**로 바꾼다 (Deploy from a branch가 아니어야 한다)
3. 저장. 이 설정이 안 돼 있으면 워크플로우가 성공해도 페이지가 안 뜬다.

### 배포 흐름 (평상시)

```
push main → Deploy PWA 워크플로우 → npm ci → npm run build → dist를 Pages에 배포
```

별도로 배포 명령을 칠 필요 없다. `main`에 push하면 자동으로 배포된다.

배포 주소: `https://<깃허브ID>.github.io/tpulse/`

### 현재 배포 워크플로우 (`.github/workflows/deploy.yml` 기준)

- `actions/checkout@v5`
- `actions/setup-node@v5` (Node 24, `cache: npm`)
- **`npm ci`** — 이 스냅샷에는 `package-lock.json`이 있으므로 `npm ci`를 쓴다.
  lock이 없던 시절의 `npm install` 설명은 현재 파일에 맞지 않아 삭제했다.
- `npm run build` (`tsc -b && vite build`)
- `actions/configure-pages@v6`, `actions/upload-pages-artifact@v5`,
  `actions/deploy-pages@v5`

### 왜 이렇게 됐는지 (이전에 실패했던 지점)

- **`npm ci` 실패 → `package-lock.json` 추가**: lock이 없으면
  `Dependencies lock file is not found`로 실패한다. 지금은 lock이 있으니 `npm ci` 유지.
- **Node 20 → 24**: Node 20은 deprecated라 액션들이 Node 24에서 강제 실행된다는
  경고가 뜬다. 현재 워크플로우는 Node 24를 명시한다.
- **`vite.config.ts`에 `base: './'`**: Pages 프로젝트 사이트는 `/tpulse/` 아래에서
  서빙되는데, base가 `/`면 JS/CSS를 `/assets/...`로 요청해서 404가 된다.
- **PWA manifest 아이콘**: `vite.config.ts`의 manifest가
  `icon-192.png` / `icon-512.png`을 가리킨다.
  **주의: 이 스냅샷에는 `public/` 폴더 자체가 없고 아이콘 파일도 없다.**
  레포에 `public/icon-192.png`, `public/icon-512.png`가 없으면
  manifest가 가리키는 아이콘이 404라 PWA 설치가 깨질 수 있다.
  아이콘을 넣기 전에는 "설치까지 확인됨"이라고 적지 않는다.

### 배포 확인 순서

1. push 후 Actions → **Deploy PWA** 초록불 확인
2. `https://<깃허브ID>.github.io/tpulse/` 접속 → 화면이 뜨는지 확인
3. 개발자도구 Network에서 JS/CSS가 404가 아닌지 확인
4. 폰에서 접속 → 브라우저 메뉴 **홈 화면에 추가** → 아이콘이 뜨는지 확인
   (위 아이콘 누락이 해결된 뒤에 확인할 것)
5. **[현재가 업데이트]** 눌러서 `prices.json`이 반영되는지 확인

### prices.json과 배포의 관계

- `prices.json`은 `public/`에 있어서 빌드 시 `dist/`로 복사된다.
  그래서 PWA는 같은 주소에서 `prices.json`을 받는다.
- `Update prices.json` 워크플로우가 `prices.json`을 커밋하면 그 커밋이 다시
  **Deploy PWA**를 트리거하니, 가격 갱신만으로도 재배포된다.
- 단, `Update prices.json`이 실패하면 빈 파일이 커밋되지 않으니 배포도 빈 파일로 안 된다.
  (0건이면 파일 작성 금지 + 종목별 실패 시 마지막 저장값 유지가 현재 동작)

## 테스트 — push 전에 로컬에서 먼저

push해서 Actions에서 테스트하지 않는다. 아래 순서대로 로컬에서 확인한다.

### 1. 로컬 mock 테스트 (필수, 가장 먼저)

진짜 네이버를 치지 않고, 가짜 네이버 서버(CP949 인코딩 + 한글 종목명 응답)를 띄워
스크립트 전체 경로를 검증한다. 끝나면 실제 `prices.json`은 원래대로 복원되니
mock 가격이 레포에 남지 않는다.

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

네이버 응답 형식 / 인코딩이 바뀌었는지 직접 확인하는 단계다.
`public/prices.json`이 실제로 갱신되니, 확인 후에는 커밋하지 않거나 원래 파일로 되돌린다.

```powershell
python scripts/fetch_prices.py
```

- `OK 000660 <가격>` 처럼 나오면 정상
- `FAIL 000660: ...` 가 나오면 그 한 줄이 원인이다. 예:
  - `'utf-8' codec can't decode byte 0xc7 ...` → 인코딩 문제 (CP949 폴백이 있는지 확인할 것)
  - `HTTP Error 403 / 404` → 네이버가 엔드포인트를 막거나 형식이 바뀐 것
  - `KeyError: 'result'` → 응답은 오는데 구조가 다른 것
- `FAIL: 0 prices fetched` 가 나오면 빈 파일을 절대 쓰지 않고 기존 `prices.json`을 그대로 둔다.
  이 상태에서 push해도 빈 파일이 커밋되지 않는다.
- 일부 종목만 실패하면 그 종목은 `KEEP <코드>`로 마지막 저장값을 유지하고,
  나머지 성공 종목만 갱신된 파일이 쓰인다.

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
| `Dependencies lock file is not found` | lock 없이 `npm ci` 실행 | `package-lock.json`이 있는 지금은 `npm ci` 유지. lock을 지우면 워크플로우도 `npm install`로 바꿔야 함 |
| Pages가 안 뜸 | Pages Source가 branch로 돼 있음 | Settings → Pages → Source를 GitHub Actions로 |
| JS/CSS 404 | `base`가 `/` | `vite.config.ts`의 `base: './'` 유지 |
| PWA 아이콘 404 / 설치 안 됨 | `public/icon-*.png` 없음 | 아이콘 파일을 `public/`에 넣을 것 (이 스냅샷에는 없음) |

## 현재 구현과 SPEC의 차이 (구현할 때 먼저 볼 것)

SPEC이 source of truth이고, 아래는 현재 파일이 SPEC과 다른 지점이다.
README를 고쳤다고 SPEC이 바뀐 게 아니다.

- **저장소**: SPEC 9.1은 IndexedDB + Dexie.js, 현재 코드는 `localStorage`다.
- **선 연결**: SPEC 4.2는 분포 점 ↔ 칩 사이 SVG 선 오버레이를 요구한다.
  현재 코드는 선택 강조(테두리 / 확대 / opacity)만 있고 SVG 선은 그리지 않는다.
  안내 문구(`점을 탭하면 아래 칩과 선으로 연결돼요`)는 선이 있다고 적혀 있으니,
  선을 구현하거나 문구를 바꿀 때까지 어긋난다.
- **복원 모드**: SPEC 9.2는 복원 시 `덮어쓰기` vs `합치기` 선택 + 합치기 시
  (종목 + 증권사 + 리포트 날짜 + 목표가) 중복 판단을 요구한다.
  현재 복원은 덮어쓰기만 하고 합치기 / 중복 판단이 없다.
- **컨센서스**: SPEC 10은 평균 vs 중앙값을 미정으로 둔다.
  현재 코드는 중앙값으로 고정해 표시한다. 평균으로 바꾸려면 SPEC부터 바꿀 것.
- **아이콘 / public/**: SPEC / manifest는 아이콘을 전제하지만,
  이 스냅샷에는 `public/` 폴더와 아이콘 파일이 없다.
- **1단계 제외 항목**: 백그라운드 자동 수집, 푸시 알림, 실시간 시세 스트리밍,
  유료 API, Play 스토어 / APK, 다크 모드 완성은 구현하지 않는다.
  (다크 모드 토글 UI 자체도 현재 코드에 없다.)

## 백업

앱 안 [백업(JSON)] / [복원] 사용. 파일명 `tpulse-backup-YYYY-MM-DD.json`
복원은 덮어쓰기 방식이므로, 복원 전에 현재 데이터를 먼저 백업해 둘 것.
