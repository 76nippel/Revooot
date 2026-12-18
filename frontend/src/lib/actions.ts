import { uid } from './format'
import type { AppState, Category, Tx } from './types'

const round2 = (n: number) => Math.round(n * 100) / 100

/** Add a transaction; by default it also moves the account balance. */
export function addTx(s: AppState, tx: Omit<Tx, 'id'> & { id?: string }, affectBalance = true): AppState {
  const t: Tx = { ...tx, id: tx.id ?? uid(), amount: round2(tx.amount) }
  return { ...s, txs: [t, ...s.txs], balance: affectBalance ? round2(s.balance + t.amount) : s.balance }
}

export function updateTx(s: AppState, tx: Tx, affectBalance: boolean): AppState {
  const old = s.txs.find((x) => x.id === tx.id)
  const delta = affectBalance && old ? tx.amount - old.amount : 0
  return { ...s, txs: s.txs.map((x) => (x.id === tx.id ? tx : x)), balance: round2(s.balance + delta) }
}

export function deleteTx(s: AppState, id: string, revertBalance: boolean): AppState {
  const old = s.txs.find((x) => x.id === id)
  return {
    ...s,
    txs: s.txs.filter((x) => x.id !== id),
    balance: revertBalance && old ? round2(s.balance - old.amount) : s.balance,
  }
}

export const simple = (s: AppState, category: Category, amount: number, title: string, note?: string) =>
  addTx(s, { date: new Date().toISOString(), title, amount, category, note })

export type TradeInput = {
  side: 'buy' | 'sell'; symbol: string; name: string; qty: number; price: number; currency: string; eurTotal: number
}

/** Simulated trade: moves cash and updates the position (average-cost method). */
export function trade(s: AppState, t: TradeInput): AppState {
  const holdings = [...s.holdings]
  const i = holdings.findIndex((h) => h.symbol === t.symbol)
  if (t.side === 'buy') {
    if (i < 0) holdings.push({ symbol: t.symbol, name: t.name, qty: t.qty, avgPrice: t.price, currency: t.currency })
    else {
      const h = holdings[i]
      const qty = h.qty + t.qty
      holdings[i] = { ...h, qty, avgPrice: (h.avgPrice * h.qty + t.price * t.qty) / qty }
    }
  } else {
    if (i < 0 || holdings[i].qty < t.qty - 1e-9) throw new Error('Nicht genügend Stück im Depot')
    const qty = holdings[i].qty - t.qty
    if (qty < 1e-9) holdings.splice(i, 1)
    else holdings[i] = { ...holdings[i], qty }
  }
  const next = addTx(s, {
    date: new Date().toISOString(),
    title: `${t.side === 'buy' ? 'Kauf' : 'Verkauf'} ${t.name}`,
    amount: t.side === 'buy' ? -t.eurTotal : t.eurTotal,
    category: t.side, symbol: t.symbol, qty: t.qty, price: t.price, currency: t.currency,
  })
  return { ...next, holdings }
}
