// SPEC 7.2/7.3: APK = direct Naver polling call (no CORS in native).
// Web DEV ONLY = Vite dev proxy (/api/naver) -> Naver. Web fallback = ./prices.json (dev only).
// No background refresh.
function parseNaver(text: string) {
  const data = JSON.parse(text);
  const it = data.result.areas[0].datas[0];
  return { currentPrice: Math.trunc(Number(it.nv)), change: Math.trunc(Number(it.cv)), changeRate: Number(it.cr) };
}
async function fetchNaverViaUrl(url: string) {
  const res = await fetch(url, { headers: { Referer: 'https://finance.naver.com/' } });
  const buf = await res.arrayBuffer();
  let text = '';
  try { text = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch { text = new TextDecoder('euc-kr').decode(buf); }
  return parseNaver(text);
}
export async function fetchPriceOne(code: string): Promise<{ currentPrice: number; change: number; changeRate: number; updatedAt: string }> {
  const isNative = typeof window !== 'undefined' && (window as any).Capacitor?.isNativePlatform?.();
  const now = new Date();
  const updatedAt = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  if (!isNative) {
    if ((import.meta as any).env?.DEV) {
      try {
        const pr = await fetchNaverViaUrl(`/api/naver/api/realtime?query=SERVICE_ITEM:${code}`);
        return { ...pr, updatedAt };
      } catch { /* fall through to prices.json */ }
    }
    const r = await fetch('./prices.json', { cache: 'no-store' });
    if (!r.ok) throw new Error('no prices.json');
    const d = await r.json();
    const pr = d.prices?.find((x: any) => x.code === code);
    if (!pr) throw new Error('no price for ' + code);
    return { currentPrice: pr.currentPrice, change: pr.change ?? 0, changeRate: pr.changeRate ?? 0, updatedAt: pr.updatedAt || updatedAt };
  }
  const pr = await fetchNaverViaUrl(`https://polling.finance.naver.com/api/realtime?query=SERVICE_ITEM:${code}`);
  return { ...pr, updatedAt };
}
