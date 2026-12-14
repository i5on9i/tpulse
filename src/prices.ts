// SPEC 7.2/7.3: APK = direct Naver polling call (no CORS in native).
// Web = ./prices.json fallback (dev only). No background refresh.
export async function fetchPriceOne(code: string): Promise<{ currentPrice: number; change: number; changeRate: number; updatedAt: string }> {
  const isNative = typeof window !== 'undefined' && (window as any).Capacitor?.isNativePlatform?.();
  const now = new Date();
  const updatedAt = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  if (!isNative) {
    const r = await fetch('./prices.json', { cache: 'no-store' });
    if (!r.ok) throw new Error('no prices.json');
    const d = await r.json();
    const p = d.prices?.find((x: any) => x.code === code);
    if (!p) throw new Error('no price for ' + code);
    return { currentPrice: p.currentPrice, change: p.change ?? 0, changeRate: p.changeRate ?? 0, updatedAt: p.updatedAt || updatedAt };
  }
  const url = `https://polling.finance.naver.com/api/realtime?query=SERVICE_ITEM:${code}`;
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0', Referer: 'https://finance.naver.com/' } });
  const buf = await res.arrayBuffer();
  let text = '';
  try { text = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch { text = new TextDecoder('euc-kr').decode(buf); }
  const data = JSON.parse(text);
  const it = data.result.areas[0].datas[0];
  return { currentPrice: Math.trunc(Number(it.nv)), change: Math.trunc(Number(it.cv)), changeRate: Number(it.cr), updatedAt };
}
