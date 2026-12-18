export type Quote = {
  symbol: string
  price?: number | null
  prevClose?: number | null
  change?: number | null
  changePct?: number | null
  dayHigh?: number | null
  dayLow?: number | null
  volume?: number | null
  currency?: string
  asOf?: string
  error?: string
}
export type Point = { t: number; c: number; h: number | null; l: number | null }
export type SearchHit = { symbol: string; name: string; exchange?: string; type?: string }

// Same-origin API. Only ticker symbols are sent; never balances or personal data.
async function get<T>(path: string): Promise<T> {
  const r = await fetch(`/api${path}`, { cache: 'no-store' })
  if (!r.ok) {
    let msg = `Fehler ${r.status}`
    try { msg = (await r.json()).detail ?? msg } catch { /* not json */ }
    throw new Error(msg)
  }
  return r.json()
}

export const fetchQuotes = (symbols: string[]) =>
  get<{ quotes: Quote[]; fetchedAt: string }>(`/quotes?symbols=${encodeURIComponent(symbols.join(','))}`)
export const fetchHistory = (symbol: string, range: string) =>
  get<{ points: Point[] }>(`/history/${encodeURIComponent(symbol)}?range=${range}`)
export const searchSymbols = (q: string) => get<{ results: SearchHit[] }>(`/search?q=${encodeURIComponent(q)}`)

export const FX = 'EURUSD=X'
