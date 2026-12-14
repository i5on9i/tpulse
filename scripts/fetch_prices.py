import json,time
from datetime import datetime,timezone,timedelta
from pathlib import Path
import urllib.request
KST=timezone(timedelta(hours=9))
BASE=Path(__file__).resolve().parent.parent
def fetch_one(code):
    url=f"https://polling.finance.naver.com/api/realtime?query=SERVICE_ITEM:{code}"
    req=urllib.request.Request(url,headers={"User-Agent":"Mozilla/5.0","Referer":"https://finance.naver.com/"})
    with urllib.request.urlopen(req,timeout=10) as r: data=json.loads(r.read().decode())
    it=data["result"]["areas"][0]["datas"][0]
    return {"code":code,"currentPrice":int(it["nv"]),"change":int(it["cv"]),"changeRate":float(it["cr"]),"updatedAt":datetime.now(KST).strftime("%Y-%m-%d %H:%M")}
def main():
    stocks=json.loads((BASE/"data/stocks.json").read_text(encoding="utf-8")); out=[]
    for s in stocks:
        try:
            p=fetch_one(s["code"]); p["name"]=s["name"]; out.append(p)
        except Exception as e: print(f"FAIL {s['code']}: {e}")
        time.sleep(0.5)
    (BASE/"public").mkdir(exist_ok=True)
    (BASE/"public/prices.json").write_text(json.dumps({"generatedAt":datetime.now(KST).strftime("%Y-%m-%d %H:%M"),"source":"naver-finance-polling","prices":out},ensure_ascii=False,indent=2),encoding="utf-8")
if __name__=="__main__": main()
