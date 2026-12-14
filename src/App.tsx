
import { useEffect, useMemo, useState } from 'react'
type TP={id:string;stockCode:string;broker:string;color:string;targetPrice:number;reportDate:string;sourceUrl?:string}
type Stock={code:string;name:string;currentPrice:number;change:number;changeRate:number;updatedAt:string}
const BROKERS:Record<string,string>={'JP모건':'#2563EB','모건스탠리':'#DC2626','노무라':'#7C3AED','번스타인':'#059669','삼성증권':'#EA580C','NH투자':'#0891B2','키움':'#DB2777','미래에셋':'#65A30D'}
const SEED_STOCKS:Stock[]=[
 {code:'000660',name:'SK하이닉스',currentPrice:512000,change:12000,changeRate:2.4,updatedAt:'2026-12-14 16:00'},
 {code:'005930',name:'삼성전자',currentPrice:78200,change:800,changeRate:1.03,updatedAt:'2026-12-14 16:00'},
 {code:'207940',name:'삼성바이오로직스',currentPrice:1045000,change:-5000,changeRate:-0.48,updatedAt:'2026-12-14 16:00'},
 {code:'035420',name:'NAVER',currentPrice:198500,change:2500,changeRate:1.28,updatedAt:'2026-12-14 16:00'},
 {code:'005380',name:'현대차',currentPrice:268000,change:3000,changeRate:1.13,updatedAt:'2026-12-14 16:00'},
]
const SEED_TP:TP[]=[
 {id:'1',stockCode:'000660',broker:'JP모건',color:BROKERS['JP모건'],targetPrice:1950000,reportDate:'2026-12-12'},
 {id:'2',stockCode:'000660',broker:'모건스탠리',color:BROKERS['모건스탠리'],targetPrice:1820000,reportDate:'2026-12-11'},
 {id:'3',stockCode:'000660',broker:'삼성증권',color:BROKERS['삼성증권'],targetPrice:1750000,reportDate:'2026-12-10'},
 {id:'4',stockCode:'000660',broker:'NH투자',color:BROKERS['NH투자'],targetPrice:1680000,reportDate:'2026-12-12'},
 {id:'5',stockCode:'005930',broker:'JP모건',color:BROKERS['JP모건'],targetPrice:98000,reportDate:'2026-12-12'},
 {id:'6',stockCode:'005930',broker:'삼성증권',color:BROKERS['삼성증권'],targetPrice:92000,reportDate:'2026-12-11'},
 {id:'7',stockCode:'005930',broker:'키움',color:BROKERS['키움'],targetPrice:89000,reportDate:'2026-12-10'},
 {id:'8',stockCode:'207940',broker:'NH투자',color:BROKERS['NH투자'],targetPrice:1250000,reportDate:'2026-12-12'},
 {id:'9',stockCode:'207940',broker:'미래에셋',color:BROKERS['미래에셋'],targetPrice:1180000,reportDate:'2026-12-11'},
 {id:'10',stockCode:'035420',broker:'노무라',color:BROKERS['노무라'],targetPrice:245000,reportDate:'2026-12-12'},
 {id:'11',stockCode:'035420',broker:'번스타인',color:BROKERS['번스타인'],targetPrice:230000,reportDate:'2026-12-09'},
 {id:'12',stockCode:'005380',broker:'키움',color:BROKERS['키움'],targetPrice:320000,reportDate:'2026-12-12'},
 {id:'13',stockCode:'005380',broker:'모건스탠리',color:BROKERS['모건스탠리'],targetPrice:310000,reportDate:'2026-12-11'},
]
const fmt=(n:number)=>n.toLocaleString('ko-KR')
const md=(d:string)=>{const [,m,dd]=d.split('-');return `${m}/${dd}`}
function load<T>(k:string,f:T):T{try{const v=localStorage.getItem(k);return v?JSON.parse(v):f}catch{return f}}
export default function App(){
 const [stocks,setStocks]=useState<Stock[]>(()=>load('tpulse-stocks',SEED_STOCKS))
 const [tps,setTps]=useState<TP[]>(()=>load('tpulse-tps',SEED_TP))
 const [heroCode,setHeroCode]=useState(()=>load('tpulse-hero','000660'))
 const [selected,setSelected]=useState<string|null>(null)
 const [status,setStatus]=useState('예시 데이터 · 로컬 저장')
 const [showForm,setShowForm]=useState(false)
 const [csv,setCsv]=useState('')
 const [form,setForm]=useState({stockCode:'000660',broker:'JP모건',targetPrice:'',reportDate:'2026-12-14',sourceUrl:''})
 useEffect(()=>{localStorage.setItem('tpulse-stocks',JSON.stringify(stocks));localStorage.setItem('tpulse-tps',JSON.stringify(tps));localStorage.setItem('tpulse-hero',JSON.stringify(heroCode))},[stocks,tps,heroCode])
 const hero=stocks.find(s=>s.code===heroCode)||stocks[0]
 const heroTPs=tps.filter(t=>t.stockCode===hero.code)
 const consensus=useMemo(()=>{if(!heroTPs.length)return 0;const v=[...heroTPs].map(t=>t.targetPrice).sort((a,b)=>a-b);return v[Math.floor(v.length/2)]},[heroTPs])
 const upside=hero?((consensus-hero.currentPrice)/hero.currentPrice*100):0
 const min=Math.min(...heroTPs.map(t=>t.targetPrice),hero.currentPrice), max=Math.max(...heroTPs.map(t=>t.targetPrice),hero.currentPrice)
 const pos=(v:number)=>max===min?50:((v-min)/(max-min)*100)
 async function refreshPrices(){
   setStatus('현재가 불러오는 중…')
   try{const r=await fetch('./prices.json',{cache:'no-store'}); if(!r.ok) throw new Error('no prices.json'); const d=await r.json();
     setStocks(prev=>prev.map(s=>{const p=d.prices?.find((x:any)=>x.code===s.code); return p&&Number.isFinite(p.currentPrice)?{...s,currentPrice:p.currentPrice,change:p.change??s.change,changeRate:p.changeRate??s.changeRate,updatedAt:p.updatedAt||s.updatedAt}:s}));
     setStatus(`현재가 업데이트 완료 · ${d.generatedAt||''} 기준`)}catch{setStatus('업데이트 실패 · 마지막 저장값 표시 중')}
 }
 useEffect(()=>{refreshPrices()},[])
 function addTP(){if(!form.targetPrice) return; const broker=form.broker; setTps(p=>[...p,{id:String(Date.now()),stockCode:form.stockCode,broker,color:BROKERS[broker]||'#9ca3af',targetPrice:Number(form.targetPrice),reportDate:form.reportDate,sourceUrl:form.sourceUrl}]); setShowForm(false)}
 function importCSV(){const lines=csv.trim().split('\n'); const next:TP[]=[]; const ns=[...stocks]; for(const line of lines){const [code,name,broker,price,date,url]=(line.split(',').map(s=>s.trim())); if(!code||!price) continue; if(!ns.find(s=>s.code===code)) ns.push({code,name:name||code,currentPrice:0,change:0,changeRate:0,updatedAt:date||''}); next.push({id:String(Date.now()+Math.random()),stockCode:code,broker:broker||'기타',color:BROKERS[broker]||'#9ca3af',targetPrice:Number(price),reportDate:date||'2026-12-14',sourceUrl:url})} setStocks(ns); setTps(p=>[...p,...next]); setCsv('')}
 function exportJSON(){const blob=new Blob([JSON.stringify({stocks,tps,heroCode,exportedAt:new Date().toISOString()},null,2)],{type:'application/json'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=`tpulse-backup-${new Date().toISOString().slice(0,10)}.json`; a.click()}
 function exportCSV(){const rows=[['code','broker','targetPrice','reportDate','sourceUrl'],...tps.map(t=>[t.stockCode,t.broker,t.targetPrice,t.reportDate,t.sourceUrl||''])]; const blob=new Blob([rows.map(r=>r.join(',')).join('\n')],{type:'text/csv'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='tpulse-tp.csv'; a.click()}
 function importJSON(e:React.ChangeEvent<HTMLInputElement>){const f=e.target.files?.[0]; if(!f) return; const r=new FileReader(); r.onload=()=>{try{const d=JSON.parse(String(r.result)); if(d.stocks) setStocks(d.stocks); if(d.tps) setTps(d.tps); if(d.heroCode) setHeroCode(d.heroCode); setStatus('JSON 복원 완료')}catch{setStatus('JSON 복원 실패')}}; r.readAsText(f)}
 return <div className="wrap">
  <header style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}><div><b style={{fontSize:22}}>TPulse</b><div className="muted">증권사 목표가 맥박 · SPEC v1.3</div></div><button onClick={refreshPrices}>현재가 업데이트</button></header>
  <div className="card"><div className="muted">{hero.name} · {hero.code} · {status}</div><div className="big">{fmt(hero.currentPrice)}원</div><div>{hero.change>=0?'+':''}{fmt(hero.change)} ({hero.changeRate}%) · 기준 {hero.updatedAt}</div><div style={{marginTop:10}}>컨센서스(중앙값) <b>{fmt(consensus)}원</b> · 상승여력 <b style={{color:upside>=0?'#dc2626':'#2563eb'}}>{upside.toFixed(1)}%</b></div><button className="ghost" style={{marginTop:10}} onClick={()=>setShowForm(!showForm)}>+ TP 추가</button></div>
  {showForm && <div className="card"><select value={form.stockCode} onChange={e=>setForm({...form,stockCode:e.target.value})}>{stocks.map(s=><option key={s.code} value={s.code}>{s.name} ({s.code})</option>)}</select><select value={form.broker} onChange={e=>setForm({...form,broker:e.target.value})}>{Object.keys(BROKERS).map(b=><option key={b}>{b}</option>)}</select><input placeholder="목표가" value={form.targetPrice} onChange={e=>setForm({...form,targetPrice:e.target.value})}/><input type="date" value={form.reportDate} onChange={e=>setForm({...form,reportDate:e.target.value})}/><input placeholder="출처 URL (선택)" value={form.sourceUrl} onChange={e=>setForm({...form,sourceUrl:e.target.value})}/><button onClick={addTP}>저장 (덮어쓰기 아님, 이력 추가)</button></div>}
  <div className="card"><h3 style={{margin:0}}>{hero.name} 목표가 분포</h3><div className="muted">상단 대표 종목 기준 · {selected?`${selected} 선택 중 · 다시 탭하면 해제`:'점을 탭하면 아래 칩과 선으로 연결돼요'}</div>
   <div style={{display:'flex',justifyContent:'space-between'}} className="muted"><span>저 {fmt(min)}</span><span>중앙 {fmt(consensus)}</span><span>고 {fmt(max)}</span></div>
   <div className="bar">{heroTPs.map(t=><div key={t.id} onClick={()=>setSelected(selected===t.broker?null:t.broker)} title={t.broker} style={{position:'absolute',left:`${pos(t.targetPrice)}%`,top:0,width:16,height:16,marginLeft:-8,borderRadius:'50%',background:t.color,border:selected===t.broker?'3px solid #111827':'2px solid #fff',opacity:selected&&selected!==t.broker?0.25:1,cursor:'pointer'}}/>)}<div className="marker" style={{left:`${pos(hero.currentPrice)}%`}}><span style={{position:'absolute',top:-18,left:-18,fontSize:11}}>현재가</span></div></div>
   <div>{heroTPs.map(t=><span key={t.id} className="chip" onClick={()=>setSelected(selected===t.broker?null:t.broker)} style={{opacity:selected&&selected!==t.broker?0.25:1,borderColor:selected===t.broker?t.color:'#e5e7eb',transform:selected===t.broker?'scale(1.05)':'none'}}><span className="dot" style={{background:t.color}}/> {t.broker} {fmt(t.targetPrice)} · <span className="bignum">{md(t.reportDate)}</span></span>)}</div></div>
  <div className="card"><h3 style={{marginTop:0}}>관심 종목</h3>{stocks.filter(s=>s.code!==hero.code).map(s=>{const list=tps.filter(t=>t.stockCode===s.code); const vals=list.map(t=>t.targetPrice); const med=vals.length?[...vals].sort((a,b)=>a-b)[Math.floor(vals.length/2)]:0; const up=s.currentPrice?((med-s.currentPrice)/s.currentPrice*100):0; return <div key={s.code} className="row" onClick={()=>{setHeroCode(s.code);setSelected(null)}} style={{padding:'14px 0',borderTop:'1px solid #f3f4f6'}}><div style={{display:'flex',justifyContent:'space-between'}}><b>{s.name} · {s.code}</b><span className="muted">최근 {list.length?md(list[list.length-1].reportDate):'-'}</span></div><div style={{display:'flex',justifyContent:'space-between',marginTop:6}}><span>{fmt(s.currentPrice)}원</span><span>상승여력 {up.toFixed(1)}%</span></div><div className="bar" style={{height:6}}>{vals.length>0&&<div className="marker" style={{left:`${Math.max(...vals)===Math.min(...vals)?50:((s.currentPrice-Math.min(...vals))/(Math.max(...vals)-Math.min(...vals))*100)}%`,height:12}}/>}</div><div>{list.map(t=><span key={t.id} className="chip"><span className="dot" style={{background:t.color}}/>{t.broker} {fmt(t.targetPrice)} · <span className="bignum">{md(t.reportDate)}</span></span>)}</div></div>})}</div>
  <div className="card"><h3 style={{marginTop:0}}>데이터</h3><p className="muted">현재가: GitHub Actions → prices.json (하루 2번). PWA는 직접 긁지 않음. 실패 시 마지막 저장값 유지.</p><textarea rows={4} placeholder="CSV 붙여넣기: 코드,종목명,증권사,목표가,날짜,출처" value={csv} onChange={e=>setCsv(e.target.value)}/><button onClick={importCSV}>CSV 가져오기</button><div style={{display:'flex',gap:8,marginTop:10,flexWrap:'wrap'}}><button onClick={exportJSON}>백업(JSON)</button><button className="ghost" onClick={exportCSV}>CSV 내보내기</button><label style={{cursor:'pointer'}}><span style={{background:'#eef2ff',padding:'8px 12px',borderRadius:999}}>복원(JSON) <input type="file" accept=".json" onChange={importJSON} hidden/></span></label></div><pre style={{whiteSpace:'pre-wrap',fontSize:12,background:'#f9fafb',padding:10,borderRadius:10}}>{`prices.json 예상 포맷:\n{"generatedAt":"2026-12-14 16:00","source":"naver-finance-polling","prices":[{"code":"000660","name":"SK하이닉스","currentPrice":512000,"change":12000,"changeRate":2.4,"updatedAt":"2026-12-14 16:00"}]}`}</pre></div>
  <p className="muted">1단계 제외: 백그라운드 자동수집 · 푸시 알림 · 실시간 시세 스트리밍 · 유료 API. 브라우저 사이트 데이터 삭제 시 로컬 DB가 날아가니 주기적으로 백업하세요.</p>
 </div>
}
