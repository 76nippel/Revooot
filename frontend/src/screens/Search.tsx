import { useEffect, useState } from 'react'
import { AssetIcon } from '../components/AssetIcon'
import { IconSearch, IconStar } from '../components/Icons'
import { Change, Page, Spinner } from '../components/ui'
import { searchSymbols, type SearchHit } from '../lib/api'
import { money } from '../lib/format'
import { useStore } from '../lib/store'

export function Search({ onClose, onOpen }: { onClose: () => void; onOpen: (symbol: string, name: string) => void }) {
  const { state, update, quotes } = useStore()
  const [q, setQ] = useState('')
  const [hits, setHits] = useState<SearchHit[]>([])
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  useEffect(() => {
    if (q.trim().length < 1) { setHits([]); setErr(''); return }
    setBusy(true)
    const t = setTimeout(() => {
      searchSymbols(q.trim()).then((r) => { setHits(r.results); setErr('') }).catch((e: Error) => setErr(e.message)).finally(() => setBusy(false))
    }, 350)
    return () => clearTimeout(t)
  }, [q])

  const local = [...state.watchlist, ...state.holdings].filter((w, i, a) => a.findIndex((x) => x.symbol === w.symbol) === i)
    .filter((w) => !q || w.symbol.toLowerCase().includes(q.toLowerCase()) || w.name.toLowerCase().includes(q.toLowerCase()))
  const remote = hits.filter((h) => !local.some((l) => l.symbol === h.symbol))
  const watched = (s: string) => state.watchlist.some((w) => w.symbol === s)
  const toggle = (symbol: string, name: string) => update((s) => ({
    ...s, watchlist: watched(symbol) ? s.watchlist.filter((w) => w.symbol !== symbol) : [...s.watchlist, { symbol, name }],
  }))

  const row = (symbol: string, name: string, extra?: string) => {
    const qt = quotes[symbol]
    return (
      <div key={symbol} className="flex items-center gap-3 px-4 py-3">
        <button onClick={() => onOpen(symbol, name)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
          <AssetIcon symbol={symbol} />
          <div className="min-w-0 flex-1">
            <div className="truncate font-medium">{symbol}</div>
            <div className="truncate text-[13px] text-white/50">{name}{extra ? ` · ${extra}` : ''}</div>
          </div>
          {qt?.price != null && <div className="text-right text-[15px]"><div className="tabular-nums">{money(qt.price, qt.currency)}</div><Change pct={qt.changePct} /></div>}
        </button>
        <button onClick={() => toggle(symbol, name)} aria-label="Watchlist" className={`p-2 ${watched(symbol) ? 'text-amber-300' : 'text-white/40'}`}><IconStar filled={watched(symbol)} /></button>
      </div>
    )
  }

  return (
    <Page>
      <div className="sticky top-0 z-10 flex items-center gap-3 bg-black/85 px-4 pt-[calc(env(safe-area-inset-top)+10px)] pb-3 backdrop-blur-xl">
        <div className="flex h-10 flex-1 items-center gap-2 rounded-full bg-[#1c1c1f] px-4">
          <IconSearch className="h-5 w-5 text-white/50" />
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Aktie, ETF oder Index" className="flex-1 bg-transparent text-[16px] outline-none placeholder:text-white/40" />
          {busy && <Spinner className="h-4 w-4" />}
        </div>
        <button onClick={onClose} className="text-[15px] text-[#8f8cff]">Fertig</button>
      </div>
      {local.length > 0 && <div className="px-5 pt-3 text-[13px] text-white/45">Deine Werte</div>}
      {local.map((l) => row(l.symbol, l.name))}
      {remote.length > 0 && <div className="px-5 pt-4 text-[13px] text-white/45">Ergebnisse</div>}
      {remote.map((h) => row(h.symbol, h.name, h.exchange))}
      {err && <p className="px-5 pt-4 text-sm text-white/45">Suche: {err}</p>}
    </Page>
  )
}
