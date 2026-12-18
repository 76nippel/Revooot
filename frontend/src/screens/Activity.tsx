import { useMemo, useState } from 'react'
import { Header } from '../components/Header'
import { IconPlus, IconSearch } from '../components/Icons'
import { MoneySheet } from '../components/MoneySheet'
import { TxRow } from '../components/TxRow'
import { Card, Segmented } from '../components/ui'
import { eur } from '../lib/format'
import { useStore } from '../lib/store'

type F = 'all' | 'in' | 'out' | 'trades'

export function Activity({ go }: { go: (to: 'settings' | 'search' | { tx: string }) => void }) {
  const { state, totals } = useStore()
  const [f, setF] = useState<F>('all')
  const [q, setQ] = useState('')
  const [add, setAdd] = useState(false)

  const groups = useMemo(() => {
    const ql = q.toLowerCase()
    const list = state.txs
      .filter((t) => f === 'all' || (f === 'trades' ? !!t.symbol : f === 'in' ? t.amount > 0 && !t.symbol : t.amount < 0 && !t.symbol))
      .filter((t) => !ql || t.title.toLowerCase().includes(ql) || t.note?.toLowerCase().includes(ql) || t.symbol?.toLowerCase().includes(ql))
      .sort((a, b) => b.date.localeCompare(a.date))
    const m = new Map<string, typeof list>()
    for (const t of list) {
      const k = new Date(t.date).toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })
      m.set(k, [...(m.get(k) ?? []), t])
    }
    return [...m]
  }, [state.txs, f, q])

  return (
    <div className="pb-28">
      <Header onProfile={() => go('settings')} onSearch={() => go('search')} />
      <div className="px-4">
        <div className="mt-3 flex items-end justify-between">
          <div>
            <h1 className="text-[30px] font-bold tracking-tight">Activity</h1>
            <div className="text-sm text-white/50">Kontostand {eur(totals.cash)}</div>
          </div>
          <button onClick={() => setAdd(true)} aria-label="Transaktion hinzufügen" className="grid h-10 w-10 place-items-center rounded-full bg-[#2a2a2e]"><IconPlus /></button>
        </div>
        <div className="mt-4 flex h-10 items-center gap-2 rounded-full bg-[#1c1c1f] px-4">
          <IconSearch className="h-4 w-4 text-white/50" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Transaktionen durchsuchen" className="flex-1 bg-transparent text-[15px] outline-none placeholder:text-white/40" />
        </div>
        <Segmented className="mt-3" value={f} onChange={setF} options={[{ v: 'all', l: 'Alle' }, { v: 'in', l: 'Einnahmen' }, { v: 'out', l: 'Ausgaben' }, { v: 'trades', l: 'Trades' }]} />
        {groups.length === 0 && <p className="py-16 text-center text-white/40">Keine Transaktionen gefunden.</p>}
        {groups.map(([month, txs]) => (
          <div key={month} className="mt-5">
            <div className="mb-2 px-1 text-[13px] font-medium text-white/50">{month}</div>
            <Card className="py-1">{txs.map((t) => <TxRow key={t.id} tx={t} onClick={() => go({ tx: t.id })} />)}</Card>
          </div>
        ))}
      </div>
      <MoneySheet mode={add ? 'add' : null} onClose={() => setAdd(false)} />
    </div>
  )
}
