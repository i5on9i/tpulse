import json,time,sys
from datetime import datetime,timezone,timedelta
from pathlib import Path
import urllib.request
KST=timezone(timedelta(hours=9))
BASE=Path(__file__).resolve().parent.parent
def fetch_one(code):
    url=f"https://polling.finance.naver.com/api/realtime?query=SERVICE_ITEM:{code}"
    req=urllib.request.Request(url,headers={"User-Agent":"Mozilla/5.0","Referer":"https://finance.naver.com/"})
    with urllib.request.urlopen(req,timeout=10) as r: data=json.loads(r.read().decode())
    # Naver polling: result.areas[0].datas[0] 에 nv(현재가)/cv(전일대비)/cr(등락률)
    it=data["result"]["areas"][0]["datas"][0]
    return {"code":code,"currentPrice":int(float(it["nv"])),"change":int(float(it["cv"])),"changeRate":float(it["cr"]),"updatedAt":datetime.now(KST).strftime("%Y-%m-%d %H:%M")}
def main():
    stocks_path=BASE/"data/stocks.json"
    if not stocks_path.exists():
        print(f"FAIL: {stocks_path} 없음. data/stocks.json을 먼저 만들 것 (SPEC 7.2). prices.json을 덮지 않음.")
        return 0  # 기존 prices.json 보존: 워크플로우를 실패로 만들지 않음
    stocks=json.loads(stocks_path.read_text(encoding="utf-8"))
    out_path=BASE/"public/prices.json"
    prev={}
    if out_path.exists():
        try: prev={x["code"]:x for x in json.loads(out_path.read_text(encoding="utf-8")).get("prices",[])}
        except Exception: prev={}
    out=[]
    for s in stocks:
        try:
            p=fetch_one(s["code"]); p["name"]=s["name"]; out.append(p)
        except Exception as e:
            print(f"FAIL {s['code']}: {e}")
            if s["code"] in prev:  # 해당 종목만 마지막 저장값으로 유지
                out.append(prev[s["code"]]); print(f"KEEP {s['code']}: 마지막 저장값 유지")
        time.sleep(0.5)
    if not out:
        print("FAIL: 가져온 가격이 0건. 기존 prices.json을 덮지 않음.")
        return 0
    out_path.parent.mkdir(exist_ok=True)
    out_path.write_text(json.dumps({"generatedAt":datetime.now(KST).strftime("%Y-%m-%d %H:%M"),"source":"naver-finance-polling","prices":out},ensure_ascii=False,indent=2),encoding="utf-8")
    print(f"OK: {len(out)}/{len(stocks)}건 -> {out_path}")
if __name__=="__main__": sys.exit(main())
