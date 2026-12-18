import { useEffect, useMemo, useState } from 'react'
import { AssetIcon } from '../components/AssetIcon'
import { PriceChart } from '../components/Charts'
import { IconBack, IconStar } from '../components/Icons'
import { SimBadge } from '../components/SimBadge'
import { TradeSheet } from '../components/TradeSheet'
import { TxRow } from '../components/TxRow'
import { Button, Card, Change, Page, Skeleton } from '../components/ui'
import { fetchHistory, type Point } from '../lib/api'
import { eur, money, qtyF, signed } from '../lib/format'
import { useStore } from '../lib/store'

const RANGES = ['1D', '1W', '1M', '3M', '6M', '1Y', '5Y'] as const

export function StockDetail({ symbol, name, onClose, onTx }: { symbol: string; name: string; onClose: () => void; onTx: (id: string) => void }) {
  const { state, update, quotes, holdingValue, toEur } = useStore()
  const [range, setRange] = useState<(typeof RANGES)[number]>('1D')
  const [pts, setPts] = useState<Point[] | null>(null)
  const [err, setErr] = useState('')
  const [hover, setHover] = useState<{ t: number; v: number } | null>(null)
  const [side, setSide] = useState<'buy' | 'sell' | null>(null)
  const q = quotes[symbol]
  const currency = q?.currency ?? 'USD'
  const held = state.holdings.find((h) => h.symbol === symbol)
  const watched = state.watchlist.some((w) => w.symbol === symbol)
  const isIndex = symbol.startsWith('^')

  useEffect(() => {
    let live = true
    setPts(null); setErr('')
    const load = () => fetchHistory(symbol, range).then((r) => live && setPts(r.points)).catch((e: Error) => live && setErr(e.message))
    load()
    const id = range === '1D' ? setInterval(load, 60_000) : undefined
    return () => { live = false; clearInterval(id) }
  }, [symbol, range])

  const data = useMemo(() => (pts ?? []).map((p) => ({ t: p.t, v: p.c })), [pts])
  const first = data[0]?.v
  const last = range === '1D' ? q?.price ?? data.at(-1)?.v : data.at(-1)?.v
  const shown = hover?.v ?? q?.price ?? data.at(-1)?.v
  const rangeChange = range === '1D' ? q?.change : first != null && last != null ? last - first : null
  const rangePct = range === '1D' ? q?.changePct : first && last != null ? ((last - first) / first) * 100 : null
  const hi = pts?.length ? Math.max(...pts.map((p) => p.h ?? p.c)) : null
  const lo = pts?.length ? Math.min(...pts.map((p) => p.l ?? p.c)) : null
  const [intPart, dec] = money(shown, currency).split(',')
  const trades = state.txs.filter((t) => t.symbol === symbol)
  const value = held ? holdingValue(held) : null
  const cost = held ? toEur(held.avgPrice * held.qty, held.currency) : null

  const toggleWatch = () => update((s) => ({
    ...s, watchlist: watched ? s.watchlist.filter((w) => w.symbol !== symbol) : [...s.watchlist, { symbol, name }],
  }))

  return (
    <Page>
      <div className="flex items-center justify-between px-4 pt-[calc(env(safe-area-inset-top)+12px)]">
        <button onClick={onClose} aria-label="Zurück" className="p-1"><IconBack className="h-6 w-6" /></button>
        <SimBadge />
        <button onClick={toggleWatch} aria-label="Watchlist" className={`p-1 ${watched ? 'text-amber-300' : ''}`}><IconStar filled={watched} className="h-6 w-6" /></button>
      </div>
      <div className="flex items-start justify-between px-5 pt-5">
        <div className="min-w-0">
          <div className="text-[17px] text-white/85">{symbol} · <span className="text-white/55">{name}</span></div>
          <div className="mt-1 text-[38px] font-bold leading-tight tracking-tight tabular-nums">
            {q?.error && shown == null ? <span className="text-2xl text-white/50">Kurs nicht verfügbar</span> : <>{intPart}{dec && <span className="text-[24px]">,{dec}</span>}</>}
          </div>
          <div className="mt-1 text-[15px]">
            {hover ? <span className="text-white/55">{new Date(hover.t).toLocaleString('de-DE')}</span>
              : <Change value={signed(rangeChange, currency)} pct={rangePct} suffix={range === '1D' ? '· Heute' : `· ${range}`} />}
          </div>
        </div>
        <AssetIcon symbol={symbol} size="w-16 h-16" />
      </div>

      <div className="mt-4 h-72">
        {err ? <div className="grid h-full place-items-center px-8 text-center text-sm text-white/50">{err}</div>
          : !pts ? <div className="px-5 pt-6"><Skeleton className="h-56 w-full" /></div>
          : <PriceChart data={data} currency={currency} intraday={range === '1D' || range === '1W'} onHover={setHover} />}
      </div>
      <div className="mx-4 mt-3 flex gap-1 rounded-full bg-[#1c1c1f] p-1">
        {RANGES.map((r) => (
          <button key={r} onClick={() => setRange(r)} className={`flex-1 rounded-full py-1.5 text-[13px] font-medium transition ${range === r ? 'bg-[#3a3a40]' : 'text-white/55'}`}>{r}</button>
        ))}
      </div>

      <Card className="mx-4 mt-4 divide-y divide-white/5 text-[15px]">
        {([
          ['Tageshoch', money(q?.dayHigh, currency)], ['Tagestief', money(q?.dayLow, currency)], ['Vortagesschluss', money(q?.prevClose, currency)],
          ['Volumen', q?.volume ? q.volume.toLocaleString('de-DE') : '–'], [`Hoch/Tief (${range})`, hi != null ? `${money(hi, currency)} / ${money(lo, currency)}` : '–'],
        ] as const).map(([k, v]) => <div key={k} className="flex justify-between px-5 py-3.5"><span className="text-white/55">{k}</span><span className="tabular-nums">{v}</span></div>)}
      </Card>
      <p className="mx-5 mt-2 text-xs text-white/35">
        {q?.asOf ? `Kursstand ${new Date(q.asOf).toLocaleString('de-DE')} · ` : ''}Quelle: Yahoo Finance über yfinance, Daten können verzögert sein.
        {q?.error && ` ${q.error}.`}
      </p>

      {held && (
        <Card className="mx-4 mt-4 p-5">
          <div className="mb-3 text-[13px] text-white/50">Deine Position</div>
          <div className="grid grid-cols-2 gap-y-3 text-[15px]">
            <div><div className="text-white/50 text-[13px]">Stück</div>{qtyF(held.qty)}</div>
            <div className="text-right"><div className="text-white/50 text-[13px]">Wert</div>{eur(value)}</div>
            <div><div className="text-white/50 text-[13px]">Ø Einkaufspreis</div>{money(held.avgPrice, held.currency)}</div>
            <div className="text-right"><div className="text-white/50 text-[13px]">Gewinn/Verlust</div>
              {value != null && cost != null ? <Change value={signed(value - cost)} pct={cost ? ((value - cost) / cost) * 100 : null} /> : '–'}</div>
          </div>
        </Card>
      )}

      {trades.length > 0 && (
        <Card className="mx-4 mt-4 py-1">
          <div className="px-4 pt-3 pb-1 text-[13px] text-white/50">Deine Trades</div>
          {trades.map((t) => <TxRow key={t.id} tx={t} onClick={() => onTx(t.id)} />)}
        </Card>
      )}
      <div className="h-28" />

      <div className="fixed inset-x-0 bottom-0 z-10 mx-auto flex max-w-[480px] gap-3 bg-gradient-to-t from-black via-black/95 to-transparent px-4 pt-6 pb-[calc(env(safe-area-inset-bottom)+12px)]">
        {isIndex ? <p className="w-full pb-2 text-center text-sm text-white/45">Indizes sind nicht direkt handelbar.</p> : <>
          <Button kind="buy" className="flex-1" disabled={q?.price == null} onClick={() => setSide('buy')}>Kaufen</Button>
          <Button kind="sell" className="flex-1" disabled={!held || q?.price == null} onClick={() => setSide('sell')}>Verkaufen</Button>
        </>}
      </div>
      <TradeSheet side={side} symbol={symbol} name={name} onClose={() => setSide(null)} />
    </Page>
  )
}
