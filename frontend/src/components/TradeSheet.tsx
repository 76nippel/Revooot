import { useEffect, useState } from 'react'
import { trade } from '../lib/actions'
import { eur, money, parseNum, qtyF } from '../lib/format'
import { useStore } from '../lib/store'
import { Button, ErrorNote, Sheet } from './ui'

export function TradeSheet({ side, symbol, name, onClose }: { side: 'buy' | 'sell' | null; symbol: string; name: string; onClose: () => void }) {
  const { state, quotes, toEur, update } = useStore()
  const [qty, setQty] = useState('')
  const [err, setErr] = useState('')
  useEffect(() => { setQty(''); setErr('') }, [side])
  const q = quotes[symbol]
  const currency = q?.currency ?? 'USD'
  const held = state.holdings.find((h) => h.symbol === symbol)?.qty ?? 0
  const n = parseNum(qty) ?? 0
  const totalNative = q?.price != null ? n * q.price : null
  const totalEur = totalNative != null ? toEur(totalNative, currency) : null
  const maxBuy = q?.price && toEur(q.price, currency) ? Math.floor((state.balance / toEur(q.price, currency)!) * 1e4) / 1e4 : 0

  const submit = () => {
    if (q?.price == null) return setErr('Kein aktueller Kurs verfügbar. Handel nicht möglich.')
    if (totalEur == null) return setErr(`Währung ${currency} kann nicht in EUR umgerechnet werden.`)
    if (!(n > 0)) return setErr('Bitte eine gültige Stückzahl eingeben.')
    if (side === 'buy' && totalEur > state.balance + 1e-9) return setErr(`Nicht genügend Guthaben. Verfügbar: ${eur(state.balance)}`)
    if (side === 'sell' && n > held + 1e-9) return setErr(`Du hältst nur ${qtyF(held)} Stück.`)
    try {
      update((s) => trade(s, { side: side!, symbol, name, qty: n, price: q.price!, currency, eurTotal: Math.round(totalEur * 100) / 100 }))
      onClose()
    } catch (e) { setErr((e as Error).message) }
  }

  return (
    <Sheet open={!!side} onClose={onClose} title={`${name} ${side === 'buy' ? 'kaufen' : 'verkaufen'}`}>
      <div className="mb-5 text-center">
        <input autoFocus inputMode="decimal" placeholder="0" value={qty} onChange={(e) => setQty(e.target.value)}
          className="w-full bg-transparent text-center text-5xl font-semibold outline-none placeholder:text-white/20" />
        <div className="mt-1 text-sm text-white/45">Stück · Kurs {money(q?.price, currency)}</div>
        <div className="mt-3 flex justify-center gap-2">
          {side === 'sell' ? <Chip onClick={() => setQty(String(held))}>Alles ({qtyF(held)})</Chip>
            : <Chip onClick={() => setQty(String(maxBuy))}>Max ({qtyF(maxBuy)})</Chip>}
        </div>
      </div>
      <div className="mb-4 divide-y divide-white/5 rounded-2xl bg-[#1c1c1f] text-[15px]">
        <Row k="Ordervolumen" v={money(totalNative, currency)} />
        {currency !== 'EUR' && <Row k="In EUR (aktueller Wechselkurs)" v={eur(totalEur)} />}
        <Row k={side === 'buy' ? 'Verfügbar' : 'Im Depot'} v={side === 'buy' ? eur(state.balance) : `${qtyF(held)} Stk.`} />
      </div>
      <p className="mb-3 text-xs text-white/40">Simulierte Order zum zuletzt verfügbaren, ggf. verzögerten Kurs. Es wird keine echte Börsenorder ausgeführt.</p>
      <ErrorNote>{err}</ErrorNote>
      <Button kind={side === 'buy' ? 'buy' : 'sell'} className="w-full" onClick={submit}>{side === 'buy' ? 'Kaufen' : 'Verkaufen'}</Button>
    </Sheet>
  )
}
const Row = ({ k, v }: { k: string; v: string }) => <div className="flex justify-between px-4 py-3"><span className="text-white/50">{k}</span><span className="tabular-nums">{v}</span></div>
const Chip = (p: React.ButtonHTMLAttributes<HTMLButtonElement>) => <button {...p} className="rounded-full bg-white/10 px-3 py-1 text-[13px] text-white/80" />
