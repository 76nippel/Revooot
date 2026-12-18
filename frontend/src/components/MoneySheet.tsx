import { useEffect, useState } from 'react'
import { addTx, simple } from '../lib/actions'
import { eur, parseNum } from '../lib/format'
import { useStore } from '../lib/store'
import type { Category } from '../lib/types'
import { Button, ErrorNote, Field, Segmented, Sheet } from './ui'

export type MoneyMode = 'deposit' | 'withdraw' | 'transfer' | 'add' | null

const titles = { deposit: 'Einzahlen', withdraw: 'Abheben', transfer: 'Überweisen', add: 'Transaktion hinzufügen' }

export function MoneySheet({ mode, onClose }: { mode: MoneyMode; onClose: () => void }) {
  const { state, update } = useStore()
  const [amount, setAmount] = useState('')
  const [text, setText] = useState('')
  const [note, setNote] = useState('')
  const [kind, setKind] = useState<'income' | 'expense'>('expense')
  const [date, setDate] = useState('')
  const [err, setErr] = useState('')

  useEffect(() => { if (mode) { setAmount(''); setText(''); setNote(''); setErr(''); setKind('expense'); setDate(new Date().toLocaleDateString('sv-SE')) } }, [mode])

  const submit = () => {
    const a = parseNum(amount)
    if (a == null || a <= 0) return setErr('Bitte einen gültigen Betrag eingeben.')
    const out = mode === 'withdraw' || mode === 'transfer' || (mode === 'add' && kind === 'expense')
    if (out && a > state.balance) return setErr(`Nicht genügend Guthaben. Verfügbar: ${eur(state.balance)}`)
    if (mode === 'transfer' && !text.trim()) return setErr('Bitte einen Empfänger angeben.')
    if (mode === 'add' && !text.trim()) return setErr('Bitte eine Beschreibung angeben.')
    update((s) => {
      if (mode === 'deposit') return simple(s, 'deposit', a, text.trim() || 'Einzahlung', note || undefined)
      if (mode === 'withdraw') return simple(s, 'withdraw', -a, text.trim() || 'Auszahlung', note || undefined)
      if (mode === 'transfer') return simple(s, 'transfer', -a, `Überweisung an ${text.trim()}`, note || undefined)
      const d = new Date(`${date}T${new Date().toTimeString().slice(0, 8)}`)
      return addTx(s, { date: isNaN(+d) ? new Date().toISOString() : d.toISOString(), title: text.trim(), amount: kind === 'income' ? a : -a, category: kind as Category, note: note || undefined })
    })
    onClose()
  }

  return (
    <Sheet open={!!mode} onClose={onClose} title={mode ? titles[mode] : ''}>
      {mode === 'add' && (
        <Segmented className="mb-4" value={kind} onChange={setKind} options={[{ v: 'expense', l: 'Ausgabe' }, { v: 'income', l: 'Einnahme' }]} />
      )}
      <div className="mb-5 text-center">
        <input
          autoFocus inputMode="decimal" placeholder="0,00" value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className="w-full bg-transparent text-center text-5xl font-semibold tracking-tight outline-none placeholder:text-white/20"
        />
        <div className="mt-1 text-sm text-white/45">EUR · Verfügbar {eur(state.balance)}</div>
      </div>
      {mode === 'transfer' && <Field label="Empfänger" placeholder="Name" value={text} onChange={(e) => setText(e.target.value)} />}
      {(mode === 'deposit' || mode === 'withdraw') && <Field label="Beschreibung (optional)" placeholder={mode === 'deposit' ? 'Einzahlung' : 'Auszahlung'} value={text} onChange={(e) => setText(e.target.value)} />}
      {mode === 'add' && <>
        <Field label="Beschreibung" placeholder="z. B. Gehalt, Miete, Supermarkt" value={text} onChange={(e) => setText(e.target.value)} />
        <Field label="Datum" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </>}
      <Field label="Notiz (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
      {mode === 'transfer' && <p className="mb-3 text-xs text-white/40">Überweisungen finden nur innerhalb der Simulation statt. Es wird kein echtes Geld bewegt.</p>}
      <ErrorNote>{err}</ErrorNote>
      <Button className="w-full" onClick={submit}>{mode ? titles[mode] : ''}</Button>
    </Sheet>
  )
}
