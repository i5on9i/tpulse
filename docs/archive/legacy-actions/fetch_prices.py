# -*- coding: utf-8 -*-
# TPulse: fetch current prices via Naver Finance polling API.
# Pure ASCII file on purpose: GitHub Actions must not fail on encoding.
# Local test: python scripts/test_prices_local.py (starts a mock server)
import json, time, sys, os
from datetime import datetime, timezone, timedelta
from pathlib import Path
import urllib.request

KST = timezone(timedelta(hours=9))
BASE = Path(__file__).resolve().parent.parent
NAVER_BASE = os.environ.get("TPULSE_NAVER_BASE", "https://polling.finance.naver.com/api/realtime")

def decode_body(raw):
    # Naver polling body is NOT always UTF-8: Korean names come back in
    # EUC-KR / CP949 (byte 0xc7, 0xbb ...). UTF-8 first, CP949 as fallback.
    # json.loads on bytes would also assume UTF-8, so decode explicitly.
    try:
        return raw.decode("utf-8")
    except UnicodeDecodeError:
        return raw.decode("cp949")

def fetch_one(code):
    url = f"{NAVER_BASE}?query=SERVICE_ITEM:{code}"
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0", "Referer": "https://finance.naver.com/"})
    with urllib.request.urlopen(req, timeout=10) as r:
        raw = r.read()
    data = json.loads(decode_body(raw))
    # Naver polling: result.areas[0].datas[0], nv=price, cv=change, cr=changeRate
    it = data["result"]["areas"][0]["datas"][0]
    return {
        "code": code,
        "currentPrice": int(float(it["nv"])),
        "change": int(float(it["cv"])),
        "changeRate": float(it["cr"]),
        "updatedAt": datetime.now(KST).strftime("%Y-%m-%d %H:%M"),
    }

def main():
    stocks_path = BASE / "data" / "stocks.json"
    if not stocks_path.exists():
        print(f"FAIL: {stocks_path} missing. Create data/stocks.json first (SPEC 7.2). prices.json untouched.")
        return 1
    stocks = json.loads(stocks_path.read_text(encoding="utf-8"))
    out_path = BASE / "public" / "prices.json"
    prev = {}
    if out_path.exists():
        try:
            prev = {x["code"]: x for x in json.loads(out_path.read_text(encoding="utf-8")).get("prices", [])}
        except Exception:
            prev = {}
    out = []
    for s in stocks:
        try:
            p = fetch_one(s["code"])
            p["name"] = s["name"]
            out.append(p)
            print(f"OK {s['code']} {p['currentPrice']}")
        except Exception as e:
            print(f"FAIL {s['code']}: {e}")
            if s["code"] in prev:
                out.append(prev[s["code"]])
                print(f"KEEP {s['code']}: last saved value kept")
        time.sleep(0.5)
    if not out:
        print("FAIL: 0 prices fetched. Existing prices.json untouched, no empty file written.")
        return 1
    out_path.parent.mkdir(exist_ok=True)
    out_path.write_text(
        json.dumps(
            {"generatedAt": datetime.now(KST).strftime("%Y-%m-%d %H:%M"), "source": "naver-finance-polling", "prices": out},
            ensure_ascii=False, indent=2,
        ),
        encoding="utf-8",
    )
    print(f"OK: {len(out)}/{len(stocks)} -> {out_path}")
    return 0

if __name__ == "__main__":
    sys.exit(main())
