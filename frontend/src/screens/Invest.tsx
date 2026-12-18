import { useMemo, useState } from 'react'
import { AssetIcon } from '../components/AssetIcon'
import { Header } from '../components/Header'
import { IconRefresh } from '../components/Icons'
import { Card, Change, Segmented, Skeleton } from '../components/ui'
import { eur, heroParts, money, qtyF, signed, timeF } from '../lib/format'
import { useStore } from '../lib/store'

type Sort = 'default' | 'gainers' | 'losers' | 'name'
const COLORS = ['#8f8cff', '#22d3a6', '#f7931a', '#e6007a', '#0ea5e9', '#eab308', '#a855f7', '#f43f5e']

export function Invest({ go }: { go: (to: 'settings' | 'search' | { symbol: string }) => void }) {
  const { state, quotes, totals, holdingValue, toEur, fetchedAt, quoteError, refresh } = useStore()
  const [tab, setTab] = useState<'market' | 'portfolio'>('market')
  const [sort, setSort] = useState<Sort>('default')

  const market = useMemo(() => {
    const list = [...state.watchlist]
    const ch = (s: string) => quotes[s]?.changePct ?? -Infinity
    if (sort === 'gainers') list.sort((a, b) => ch(b.symbol) - ch(a.symbol))
    if (sort === 'losers') list.sort((a, b) => (quotes[a.symbol]?.changePct ?? Infinity) - (quotes[b.symbol]?.changePct ?? Infinity))
    if (sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name))
    return list
  }, [state.watchlist, quotes, sort])

  const alloc = useMemo(() => {
    const rows = state.holdings.map((h) => ({ h, v: holdingValue(h) ?? 0 }))
    const sum = rows.reduce((a, r) => a + r.v, 0)
    return rows.sort((a, b) => b.v - a.v).map((r, i) => ({ ...r, pct: sum ? (r.v / sum) * 100 : 0, color: COLORS[i % COLORS.length] }))
  }, [state.holdings, holdingValue])

  const [main, cents] = heroParts(totals.portfolioValue)

  return (
    <div className="pb-28">
      <Header onProfile={() => go('settings')} onSearch={() => go('search')} />
      <div className="px-4">
        <Card className="invest-bg mt-3 p-5">
          <div className="text-[13px] text-white/60">Depotwert</div>
          <div className="mt-1 text-[36px] font-bold leading-tight tracking-tight tabular-nums">{main}<span className="text-[20px]">{cents}</span></div>
          <div className="mt-1 text-[15px]">
            {totals.pnl != null ? <Change value={signed(totals.pnl)} pct={totals.pnlPct} suffix="Gesamt" /> : <span className="text-white/45">–</span>}
          </div>
          {alloc.length > 0 && <>
            <div className="mt-4 flex h-2 overflow-hidden rounded-full bg-white/10">
              {alloc.map((a) => <div key={a.h.symbol} style={{ width: `${a.pct}%`, background: a.color }} />)}
            </div>
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-white/60">
              {alloc.map((a) => <span key={a.h.symbol} className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: a.color }} />{a.h.symbol} {a.pct.toFixed(1).replace('.', ',')} %</span>)}
            </div>
          </>}
        </Card>

        <div className="mt-4 flex items-center gap-2">
          <Segmented className="flex-1" value={tab} onChange={setTab} options={[{ v: 'market', l: 'Markt & Watchlist' }, { v: 'portfolio', l: 'Portfolio' }]} />
        </div>

        {tab === 'market' && <>
          <div className="mt-3 flex gap-2 overflow-x-auto no-scrollbar">
            {([['default', 'Standard'], ['gainers', 'Top-Gewinner'], ['losers', 'Top-Verlierer'], ['name', 'Name']] as [Sort, string][]).map(([v, l]) => (
              <button key={v} onClick={() => setSort(v)} className={`shrink-0 rounded-full px-4 py-1.5 text-[14px] font-medium ${sort === v ? 'bg-[#2a2a2e] text-white' : 'text-white/55'}`}>{l}</button>
            ))}
          </div>
          <Card className="mt-3 py-1">
            {market.length === 0 && <p className="px-4 py-8 text-center text-sm text-white/40">Watchlist ist leer. Über die Suche Aktien hinzufügen.</p>}
            {market.map((w) => {
              const q = quotes[w.symbol]
              return (
                <button key={w.symbol} onClick={() => go({ symbol: w.symbol })} className="flex w-full items-center gap-3 px-4 py-3.5 text-left active:bg-white/5">
                  <AssetIcon symbol={w.symbol} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[17px] font-medium">{w.symbol.replace('^', '')}</div>
                    <div className="truncate text-[14px] text-white/50">{w.name}</div>
                  </div>
                  <div className="text-right">
                    {!q ? <><Skeleton className="mb-1 h-4 w-20" /><Skeleton className="ml-auto h-3 w-12" /></>
                      : q.error ? <span className="text-[13px] text-white/40">Nicht verfügbar</span>
                      : <><div key={q.price ?? 0} className="anim-flash text-[17px] tabular-nums">{w.symbol.startsWith('^') ? q.price?.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : money(q.price, q.currency)}</div>
                        <div className="text-[14px]"><Change pct={q.changePct} /></div></>}
                  </div>
                </button>
              )
            })}
          </Card>
        </>}

        {tab === 'portfolio' && (
          <Card className="mt-3 py-1">
            {state.holdings.length === 0 && <p className="px-4 py-8 text-center text-sm text-white/40">Noch keine Positionen. Öffne eine Aktie und tippe auf Kaufen.</p>}
            {state.holdings.map((h) => {
              const v = holdingValue(h)
              const avgEur = toEur(h.avgPrice * h.qty, h.currency)
              const pnl = v != null && avgEur != null ? v - avgEur : null
              return (
                <button key={h.symbol} onClick={() => go({ symbol: h.symbol })} className="flex w-full items-center gap-3 px-4 py-3.5 text-left active:bg-white/5">
                  <AssetIcon symbol={h.symbol} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[17px] font-medium">{h.name}</div>
                    <div className="truncate text-[13px] text-white/50">{qtyF(h.qty)} Stk. · Ø {money(h.avgPrice, h.currency)}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-[17px] tabular-nums">{eur(v)}</div>
                    <div className="text-[13px]">{pnl != null && avgEur ? <Change value={signed(pnl)} pct={(pnl / avgEur) * 100} /> : '–'}</div>
                  </div>
                </button>
              )
            })}
          </Card>
        )}

        <div className="mt-4 flex items-center justify-center gap-2 text-center text-xs text-white/40">
          <span>{quoteError ? `Marktdaten: ${quoteError}` : fetchedAt ? `Aktualisiert ${timeF(fetchedAt)} · Yahoo Finance, ggf. verzögert` : 'Lade Marktdaten…'}</span>
          <button onClick={refresh} aria-label="Aktualisieren" className="p-1"><IconRefresh className="h-4 w-4" /></button>
        </div>
      </div>
    </div>
  )
}
