import { deleteTx } from '../lib/actions'
import { dateF, money, qtyF, signed } from '../lib/format'
import { useStore } from '../lib/store'
import { txLabels } from './TxRow'
import { Button, Sheet } from './ui'

export function TxSheet({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { state, update } = useStore()
  const tx = state.txs.find((t) => t.id === id)
  const rows: [string, string][] = tx ? [
    ['Art', txLabels[tx.category]],
    ['Datum', `${dateF(tx.date)}, ${new Date(tx.date).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })}`],
    ...(tx.symbol ? [['Wertpapier', tx.symbol], ['Stück', qtyF(tx.qty ?? 0)], ['Kurs', money(tx.price, tx.currency)]] as [string, string][] : []),
    ...(tx.note ? [['Notiz', tx.note]] as [string, string][] : []),
  ] : []
  const isTrade = tx?.category === 'buy' || tx?.category === 'sell'
  return (
    <Sheet open={!!tx} onClose={onClose} title="Transaktion">
      {tx && <>
        <div className="mb-5 text-center">
          <div className={`text-4xl font-semibold tabular-nums ${tx.amount > 0 ? 'text-[#22d3a6]' : ''}`}>{signed(tx.amount)}</div>
          <div className="mt-1 text-white/60">{tx.title}</div>
        </div>
        <div className="mb-5 divide-y divide-white/5 rounded-2xl bg-[#1c1c1f]">
          {rows.map(([k, v]) => <div key={k} className="flex justify-between px-4 py-3 text-[15px]"><span className="text-white/50">{k}</span><span className="text-right">{v}</span></div>)}
        </div>
        {isTrade ? <p className="text-center text-xs text-white/40">Trades bleiben als Historie erhalten.</p> : (
          <Button kind="danger" className="w-full" onClick={() => { update((s) => deleteTx(s, tx.id, true)); onClose() }}>Löschen und Kontostand anpassen</Button>
        )}
      </>}
    </Sheet>
  )
}
