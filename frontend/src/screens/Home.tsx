import { useMemo, useState } from 'react'
import { AssetIcon } from '../components/AssetIcon'
import { HeroLine } from '../components/Charts'
import { Header } from '../components/Header'
import { IconDown, IconPlus, IconSwap, IconUp } from '../components/Icons'
import { MoneySheet, type MoneyMode } from '../components/MoneySheet'
import { TxRow } from '../components/TxRow'
import { Card, Change, Segmented } from '../components/ui'
import { eur, heroParts, money, qtyF, signed } from '../lib/format'
import { useStore } from '../lib/store'

const RANGES = [{ v: '7', l: '1W' }, { v: '30', l: '1M' }, { v: '90', l: '3M' }, { v: '365', l: '1Y' }, { v: '0', l: 'Alle' }] as const
type R = (typeof RANGES)[number]['v']

export function Home({ go }: { go: (to: 'settings' | 'search' | 'activity' | { symbol: string } | { tx: string }) => void }) {
  const { state, totals, quotes, holdingValue } = useStore()
  const [mode, setMode] = useState<MoneyMode>(null)
  const [view, setView] = useState<'total' | 'cash'>('total')
  const [range, setRange] = useState<R>('30')

  const value = view === 'total' ? totals.total : totals.cash
  const change = view === 'total' ? totals.dayChange : totals.cashDayChange
  const base = value != null && change != null ? value - change : null
  const changePct = view === 'total' ? totals.dayChangePct : base ? (change! / base) * 100 : null
  const [main, cents] = heroParts(value)

  const chart = useMemo(() => {
    const from = range === '0' ? '' : new Date(Date.now() - Number(range) * 864e5).toLocaleDateString('sv-SE')
    const pts = state.history.filter((p) => p.date >= from).map((p) => ({ t: new Date(p.date).getTime(), v: view === 'total' ? p.value : p.cash }))
    return pts
  }, [state.history, range, view])

  return (
    <div className="pb-28">
      <div className="hero-bg relative">
        <Header glass onProfile={() => go('settings')} onSearch={() => go('search')} />
        <button onClick={() => setView(view === 'total' ? 'cash' : 'total')} className="block w-full pt-8 text-center">
          <div className="mb-1 text-[13px] font-medium text-white/75">{view === 'total' ? 'Gesamtvermögen' : 'Kontostand'}</div>
          <div className="anim-rise text-[52px] font-bold leading-none tracking-tight tabular-nums">
            {main}<span className="text-[26px]">{cents}</span>
          </div>
          <div className="mt-3 text-[15px] font-medium text-white/90">
            {change == null ? <span className="text-white/60">{view === 'total' && totals.total == null ? 'Kurse werden geladen…' : 'Noch kein Vortageswert'}</span>
              : <Change value={signed(change)} pct={changePct} suffix="Heute" />}
          </div>
        </button>
        <div className="h-44 px-0 pt-4">
          {chart.length > 1 ? <HeroLine data={chart} /> : <div className="grid h-full place-items-center text-sm text-white/40">Der Verlauf erscheint ab dem zweiten Tag</div>}
        </div>
        <div className="flex justify-center px-4 pb-2"><Segmented className="w-full max-w-xs bg-white/8" value={range} onChange={setRange} options={RANGES as unknown as { v: R; l: string }[]} /></div>
      </div>

      <div className="px-4">
        <div className="mt-4 grid grid-cols-2 gap-3">
          <button onClick={() => setMode('deposit')} className="flex h-14 items-center justify-center gap-2 rounded-full bg-[#2a2a2e] text-[17px] font-semibold active:scale-[.98] transition"><IconDown />Einzahlen</button>
          <button onClick={() => setMode('withdraw')} className="flex h-14 items-center justify-center gap-2 rounded-full bg-[#2a2a2e] text-[17px] font-semibold active:scale-[.98] transition"><IconUp />Abheben</button>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <button onClick={() => setMode('transfer')} className="flex h-11 items-center justify-center gap-2 rounded-full bg-[#18181b] text-[15px] text-white/85 active:scale-[.98] transition"><IconSwap className="h-4 w-4" />Überweisen</button>
          <button onClick={() => setMode('add')} className="flex h-11 items-center justify-center gap-2 rounded-full bg-[#18181b] text-[15px] text-white/85 active:scale-[.98] transition"><IconPlus className="h-4 w-4" />Transaktion</button>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          {[['Konto', eur(totals.cash), ''], ['Einnahmen', eur(totals.income), 'text-[#22d3a6]'], ['Ausgaben', eur(totals.expense), 'text-[#ff5a6b]']].map(([l, v, c]) => (
            <Card key={l} className="px-2 py-3"><div className="text-[12px] text-white/50">{l}{l !== 'Konto' && ' (Monat)'}</div><div className={`mt-0.5 truncate text-[14px] font-semibold tabular-nums ${c}`}>{v}</div></Card>
          ))}
        </div>

        {state.holdings.length > 0 && (
          <Card className="mt-4 py-2">
            <div className="flex items-baseline justify-between px-4 pt-2 pb-1">
              <span className="text-[13px] text-white/50">Depot</span>
              <span className="text-[13px] tabular-nums text-white/70">{eur(totals.portfolioValue)}</span>
            </div>
            {state.holdings.map((h) => {
              const q = quotes[h.symbol]
              return (
                <button key={h.symbol} onClick={() => go({ symbol: h.symbol })} className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-white/5">
                  <AssetIcon symbol={h.symbol} size="w-12 h-12" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[17px] font-medium">{h.name}</div>
                    <div className="truncate text-[14px] text-white/50">{qtyF(h.qty)} {h.symbol} · {money(q?.price, h.currency)}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-[17px] font-medium tabular-nums">{eur(holdingValue(h))}</div>
                    <div className="text-[14px]"><Change pct={q?.changePct} /></div>
                  </div>
                </button>
              )
            })}
          </Card>
        )}

        <Card className="mt-4 py-2">
          <div className="flex items-center justify-between px-4 pt-2 pb-1">
            <span className="text-[13px] text-white/50">Letzte Transaktionen</span>
            <button onClick={() => go('activity')} className="text-[13px] text-[#8f8cff]">Alle</button>
          </div>
          {state.txs.length === 0 && <p className="px-4 py-6 text-center text-sm text-white/40">Noch keine Transaktionen. Starte mit einer Einzahlung.</p>}
          {state.txs.slice(0, 5).map((t) => <TxRow key={t.id} tx={t} onClick={() => go({ tx: t.id })} />)}
        </Card>
      </div>
      <MoneySheet mode={mode} onClose={() => setMode(null)} />
    </div>
  )
}
