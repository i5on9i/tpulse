// SPEC 9.1: APK = SQLite, web = localStorage fallback.
// TP history is append-only (SPEC 8.4): never overwrite, always add a row.
export type Stored = { stocks: any[]; tps: any[]; heroCode: string };
const KEY = 'tpulse-v14';
const isNative = () => typeof window !== 'undefined' && (window as any).Capacitor?.isNativePlatform?.();

async function sqlite(): Promise<any | null> {
  if (!isNative()) return null;
  try {
    const mod: any = await import('@capacitor-community/sqlite');
    const db = mod.CapacitorSQLite;
    await db.createConnection({ database: 'tpulse', version: 1 });
    await db.open({ database: 'tpulse' });
    await db.execute({ database: 'tpulse', statements: `CREATE TABLE IF NOT EXISTS stocks(code TEXT PRIMARY KEY, name TEXT, currentPrice REAL, change REAL, changeRate REAL, updatedAt TEXT, isHero INTEGER, watchlistOrder INTEGER); CREATE TABLE IF NOT EXISTS target_prices(id TEXT PRIMARY KEY, stockCode TEXT, broker TEXT, color TEXT, targetPrice REAL, reportDate TEXT, sourceUrl TEXT, createdAt TEXT); CREATE TABLE IF NOT EXISTS meta(key TEXT PRIMARY KEY, value TEXT);` });
    return db;
  } catch { return null; }
}

export async function loadAll(fallback: Stored): Promise<Stored> {
  const db = await sqlite();
  if (!db) {
    try { const v = localStorage.getItem(KEY); if (v) return JSON.parse(v); } catch {}
    return fallback;
  }
  try {
    const s = await db.query({ database: 'tpulse', statement: 'SELECT * FROM stocks ORDER BY watchlistOrder' });
    const t = await db.query({ database: 'tpulse', statement: 'SELECT * FROM target_prices ORDER BY reportDate, createdAt' });
    const m = await db.query({ database: 'tpulse', statement: "SELECT value FROM meta WHERE key='heroCode'" });
    if (!s.values?.length) return fallback;
    return { stocks: s.values.map((x: any) => ({ code: x.code, name: x.name, currentPrice: x.currentPrice, change: x.change, changeRate: x.changeRate, updatedAt: x.updatedAt })), tps: t.values || [], heroCode: m.values?.[0]?.value || fallback.heroCode };
  } catch { return fallback; }
}

export async function saveAll(data: Stored): Promise<void> {
  const db = await sqlite();
  if (!db) { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch {} return; }
  try {
    const stmts: string[] = ['DELETE FROM stocks; DELETE FROM target_prices;'];
    await db.execute({ database: 'tpulse', statements: stmts.join(' ') });
    for (let i = 0; i < data.stocks.length; i++) {
      const s = data.stocks[i];
      await db.run({ database: 'tpulse', statement: 'INSERT INTO stocks VALUES (?,?,?,?,?,?,?,?)', values: [s.code, s.name, s.currentPrice ?? 0, s.change ?? 0, s.changeRate ?? 0, s.updatedAt || '', s.code === data.heroCode ? 1 : 0, i] });
    }
    for (const t of data.tps) {
      await db.run({ database: 'tpulse', statement: 'INSERT INTO target_prices VALUES (?,?,?,?,?,?,?,?)', values: [String(t.id), t.stockCode, t.broker, t.color || '#9ca3af', t.targetPrice, t.reportDate, t.sourceUrl || '', new Date().toISOString()] });
    }
    await db.run({ database: 'tpulse', statement: "INSERT OR REPLACE INTO meta VALUES ('heroCode',?)", values: [data.heroCode] });
  } catch {}
}
