const eurF = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' })
export const eur = (n: number | null | undefined) => (n == null || !isFinite(n) ? '–' : eurF.format(n))
export const money = (n: number | null | undefined, cur = 'USD') =>
  n == null || !isFinite(n) ? '–' : new Intl.NumberFormat('de-DE', { style: 'currency', currency: cur, maximumFractionDigits: Math.abs(n) < 1 ? 4 : 2 }).format(n)
export const signed = (n: number | null | undefined, cur = 'EUR') =>
  n == null || !isFinite(n) ? '–' : (n > 0 ? '+' : n < 0 ? '−' : '') + money(Math.abs(n), cur)
export const pct = (n: number | null | undefined) =>
  n == null || !isFinite(n) ? '–' : `${Math.abs(n).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} %`
export const qtyF = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 6 })
export const dateF = (iso: string) =>
  new Date(iso).toLocaleDateString('de-DE', { day: '2-digit', month: 'short', year: 'numeric' })
export const timeF = (iso: string) => new Date(iso).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
export const today = () => new Date().toLocaleDateString('sv-SE') // YYYY-MM-DD, local
export const uid = () => crypto.randomUUID()
/** Split "5.432,10 €" style for the big hero number: returns [main, decimals]. */
export function heroParts(n: number | null) {
  if (n == null || !isFinite(n)) return ['–', '']
  const s = eurF.format(n)
  const m = s.match(/^(.*),(\d{2})(\s?€)$/)
  return m ? [m[1], `,${m[2]} €`] : [s, '']
}
/** Parse German or English number input ("1.234,5" or "1234.5"). */
export function parseNum(s: string): number | null {
  const t = s.trim().replace(/\s|€|\$/g, '')
  if (!t) return null
  const norm = t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t
  const n = Number(norm)
  return isFinite(n) ? n : null
}
