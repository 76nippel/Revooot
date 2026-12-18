export type Category = 'deposit' | 'withdraw' | 'transfer' | 'income' | 'expense' | 'buy' | 'sell'

export type Tx = {
  id: string
  date: string // ISO
  title: string
  amount: number // EUR, signed (+ in, - out)
  category: Category
  note?: string
  // trades only
  symbol?: string
  qty?: number
  price?: number // per share, native currency
  currency?: string
}

export type Holding = {
  symbol: string
  name: string
  qty: number
  avgPrice: number // native currency per share
  currency: string
  valueOverride?: number | null // EUR
}

export type WatchItem = { symbol: string; name: string }
export type WealthPoint = { date: string; value: number; cash: number } // date YYYY-MM-DD

export type Overrides = Partial<Record<
  'totalWealth' | 'portfolioValue' | 'pnl' | 'pnlPct' | 'dayChange' | 'income' | 'expense', number | null
>>

export type AppState = {
  v: 1
  profile: { name: string }
  balance: number
  txs: Tx[]
  holdings: Holding[]
  watchlist: WatchItem[]
  history: WealthPoint[]
  overrides: Overrides
  autoLockMin: number
}

export const initialState = (name = ''): AppState => ({
  v: 1,
  profile: { name },
  balance: 0,
  txs: [],
  holdings: [],
  watchlist: [
    { symbol: 'AAPL', name: 'Apple' }, { symbol: 'NVDA', name: 'NVIDIA' }, { symbol: 'MSFT', name: 'Microsoft' },
    { symbol: 'TSLA', name: 'Tesla' }, { symbol: 'AMZN', name: 'Amazon' }, { symbol: 'GOOGL', name: 'Alphabet' },
    { symbol: 'META', name: 'Meta Platforms' }, { symbol: 'BRK-B', name: 'Berkshire Hathaway' },
    { symbol: '^GSPC', name: 'S&P 500' }, { symbol: '^NDX', name: 'NASDAQ 100' },
  ],
  history: [],
  overrides: {},
  autoLockMin: 2,
})
