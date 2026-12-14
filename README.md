# TPulse PWA

SPEC.md가 single source of truth (v1.3).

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

## 백업
앱 안 [백업(JSON)] / [복원] 사용. 파일명 `tpulse-backup-YYYY-MM-DD.json`
