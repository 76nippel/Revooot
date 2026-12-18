import { dateF, money, qtyF, signed } from '../lib/format'
import type { Tx } from '../lib/types'
import { AssetIcon } from './AssetIcon'
import { IconDown, IconSwap, IconUp } from './Icons'

const labels: Record<Tx['category'], string> = {
  deposit: 'Einzahlung', withdraw: 'Auszahlung', transfer: 'Überweisung', income: 'Einnahme', expense: 'Ausgabe', buy: 'Kauf', sell: 'Verkauf',
}

export function TxRow({ tx, onClick }: { tx: Tx; onClick?: () => void }) {
  const icon = tx.symbol ? <AssetIcon symbol={tx.symbol} /> : (
    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#26262b] text-white/80">
      {tx.category === 'transfer' ? <IconSwap /> : tx.amount >= 0 ? <IconDown /> : <IconUp />}
    </span>
  )
  const sub = tx.symbol && tx.qty ? `${qtyF(tx.qty)} Stk. · ${money(tx.price, tx.currency)}` : `${labels[tx.category]} · ${dateF(tx.date)}`
  return (
    <button onClick={onClick} className="flex w-full items-center gap-3 px-4 py-3 text-left transition active:bg-white/5">
      {icon}
      <div className="min-w-0 flex-1">
        <div className="truncate text-[16px] font-medium">{tx.title}</div>
        <div className="truncate text-[13px] text-white/50">{sub}</div>
      </div>
      <div className={`text-right text-[16px] font-medium tabular-nums ${tx.amount > 0 ? 'text-[#22d3a6]' : ''}`}>{signed(tx.amount)}</div>
    </button>
  )
}
export { labels as txLabels }
