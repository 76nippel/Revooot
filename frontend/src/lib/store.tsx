import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { FX, fetchQuotes, type Quote } from './api'
import { today } from './format'
import type { AppState, Holding } from './types'
import { writeState, type Session } from './vault'

export type Totals = {
  cash: number
  portfolioValue: number | null
  costBasis: number | null
  pnl: number | null
  pnlPct: number | null
  total: number | null
  dayChange: number | null
  dayChangePct: number | null
  cashDayChange: number | null
  income: number
  expense: number
}

type Ctx = {
  state: AppState
  update: (fn: (s: AppState) => AppState) => void
  quotes: Record<string, Quote>
  fx: number | null
  fetchedAt: string | null
  quoteError: string | null
  refresh: () => void
  totals: Totals
  toEur: (amount: number, currency?: string) => number | null
  holdingValue: (h: Holding) => number | null
  lock: () => void
}

const StoreCtx = createContext<Ctx | null>(null)
export const useStore = () => useContext(StoreCtx)!

export function StoreProvider({ session, initial, onLock, children }: { session: Session; initial: AppState; onLock: () => void; children: ReactNode }) {
  const [state, setState] = useState(initial)
  const [quotes, setQuotes] = useState<Record<string, Quote>>({})
  const [fetchedAt, setFetchedAt] = useState<string | null>(null)
  const [quoteError, setQuoteError] = useState<string | null>(null)
  const stateRef = useRef(state)
  stateRef.current = state

  const update = useCallback((fn: (s: AppState) => AppState) => setState((s) => fn(s)), [])

  // Persist (encrypted) shortly after each change.
  useEffect(() => {
    const t = setTimeout(() => writeState(session, state), 250)
    return () => clearTimeout(t)
  }, [session, state])

  // ---- market data polling ----
  const symbols = useMemo(() => {
    const set = new Set([FX, ...state.watchlist.map((w) => w.symbol), ...state.holdings.map((h) => h.symbol)])
    return [...set]
  }, [state.watchlist, state.holdings])
  const symKey = symbols.join(',')

  const refresh = useCallback(() => {
    fetchQuotes(symKey.split(','))
      .then((r) => {
        setQuotes((q) => {
          const next = { ...q }
          for (const x of r.quotes) if (!x.error || !next[x.symbol]?.price) next[x.symbol] = x
          return next
        })
        setFetchedAt(r.fetchedAt)
        setQuoteError(r.quotes.every((q) => q.error) ? r.quotes[0]?.error ?? 'Keine Daten' : null)
      })
      .catch((e: Error) => setQuoteError(e.message || 'Marktdaten nicht erreichbar'))
  }, [symKey])

  useEffect(() => {
    refresh()
    const id = setInterval(() => document.visibilityState === 'visible' && refresh(), 15_000)
    const onShow = () => document.visibilityState === 'visible' && refresh() // fresh prices when returning to the app
    document.addEventListener('visibilitychange', onShow)
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', onShow) }
  }, [refresh])

  const fx = quotes[FX]?.price ?? null // USD per 1 EUR
  const toEur = useCallback((amount: number, currency = 'USD') => {
    if (currency === 'EUR') return amount
    if (currency === 'USD') return fx ? amount / fx : null
    return null // shortcut: only USD and EUR are converted; add more FX pairs if needed
  }, [fx])

  const holdingValue = useCallback((h: Holding) => {
    if (h.valueOverride != null) return h.valueOverride
    const p = quotes[h.symbol]?.price
    return p == null ? null : toEur(p * h.qty, h.currency)
  }, [quotes, toEur])

  const totals = useMemo<Totals>(() => {
    const o = state.overrides
    let pv: number | null = 0
    let cost: number | null = 0
    for (const h of state.holdings) {
      const v = holdingValue(h)
      const c = toEur(h.avgPrice * h.qty, h.currency)
      pv = v == null || pv == null ? null : pv + v
      cost = c == null || cost == null ? null : cost + c
    }
    const portfolioValue = o.portfolioValue ?? pv
    const pnl = o.pnl ?? (portfolioValue != null && cost != null ? portfolioValue - cost : null)
    const pnlPct = o.pnlPct ?? (pnl != null && cost ? (pnl / cost) * 100 : null)
    const total = o.totalWealth ?? (portfolioValue != null ? state.balance + portfolioValue : null)
    const t = today()
    const prev = [...state.history].filter((p) => p.date < t).sort((a, b) => a.date.localeCompare(b.date)).at(-1)
    const dayChange = o.dayChange ?? (prev && total != null ? total - prev.value : null)
    const base = total != null && dayChange != null ? total - dayChange : null
    const month = t.slice(0, 7)
    let income = 0, expense = 0
    for (const x of state.txs) {
      if (x.category === 'buy' || x.category === 'sell' || !x.date.startsWith(month)) continue
      if (x.amount > 0) income += x.amount; else expense -= x.amount
    }
    return {
      cash: state.balance, portfolioValue, costBasis: cost, pnl, pnlPct, total, dayChange,
      dayChangePct: base ? (dayChange! / base) * 100 : null,
      cashDayChange: prev ? state.balance - prev.cash : null,
      income: o.income ?? income, expense: o.expense ?? expense,
    }
  }, [state, holdingValue, toEur])

  // Record one wealth snapshot per day (used for the wealth chart and day change).
  useEffect(() => {
    if (totals.total == null) return
    const t = today()
    const cur = state.history.find((p) => p.date === t)
    if (cur && Math.abs(cur.value - totals.total) < 0.005 && Math.abs(cur.cash - state.balance) < 0.005) return
    update((s) => ({
      ...s,
      history: [...s.history.filter((p) => p.date !== t), { date: t, value: totals.total!, cash: s.balance }]
        .sort((a, b) => a.date.localeCompare(b.date)),
    }))
  }, [totals.total, state.balance, state.history, update])

  // Auto-lock after the app was in the background for a while.
  useEffect(() => {
    let hiddenAt = 0
    const onVis = () => {
      if (document.visibilityState === 'hidden') hiddenAt = Date.now()
      else if (hiddenAt && Date.now() - hiddenAt > stateRef.current.autoLockMin * 60_000) onLock()
    }
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [onLock])

  const lock = useCallback(() => { writeState(session, stateRef.current).finally(onLock) }, [session, onLock])

  return (
    <StoreCtx.Provider value={{ state, update, quotes, fx, fetchedAt, quoteError, refresh, totals, toEur, holdingValue, lock }}>
      {children}
    </StoreCtx.Provider>
  )
}
