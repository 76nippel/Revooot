// Self-check for money logic: run with `npx tsx src/lib/actions.test.ts`
import assert from 'node:assert/strict'
import { addTx, deleteTx, trade, updateTx } from './actions'
import { initialState } from './types'

let s = { ...initialState(), balance: 1000 }
s = addTx(s, { date: '2026-01-01', title: 'Gehalt', amount: 500.005, category: 'income' })
assert.equal(s.balance, 1500.01)
s = updateTx(s, { ...s.txs[0], amount: 400 }, true)
assert.equal(s.balance, 1400)
s = deleteTx(s, s.txs[0].id, true)
assert.equal(s.balance, 1000)
s = trade(s, { side: 'buy', symbol: 'AAPL', name: 'Apple', qty: 2, price: 100, currency: 'USD', eurTotal: 180 })
s = trade(s, { side: 'buy', symbol: 'AAPL', name: 'Apple', qty: 2, price: 200, currency: 'USD', eurTotal: 360 })
assert.equal(s.holdings[0].avgPrice, 150)
assert.equal(s.balance, 460)
s = trade(s, { side: 'sell', symbol: 'AAPL', name: 'Apple', qty: 4, price: 210, currency: 'USD', eurTotal: 760 })
assert.equal(s.holdings.length, 0)
assert.equal(s.balance, 1220)
assert.throws(() => trade(s, { side: 'sell', symbol: 'AAPL', name: 'Apple', qty: 1, price: 1, currency: 'USD', eurTotal: 1 }))
console.log('actions ok')
