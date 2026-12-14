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
