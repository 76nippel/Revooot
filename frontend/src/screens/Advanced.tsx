import { useState } from 'react'
import { Button, ErrorNote, Field, Page, Sheet, Spinner } from '../components/ui'
import { addTx, deleteTx, updateTx } from '../lib/actions'
import { dateF, eur, money, parseNum, qtyF, signed, today } from '../lib/format'
import { sampleTxs } from '../lib/sample'
import { useStore } from '../lib/store'
import type { Category, Holding, Overrides, Tx, WealthPoint } from '../lib/types'
import { checkAdmin, hasAdmin, setAdmin, verifyRecovery } from '../lib/vault'
import { Group, Row } from './Settings'

/** Password gate in front of the admin area. */
export function AdvancedGate({ onClose }: { onClose: () => void }) {
  const [ok, setOk] = useState(false)
  const [creating] = useState(!hasAdmin())
  const [resetting, setResetting] = useState(false)
  const [a, setA] = useState(''), [b, setB] = useState(''), [rec, setRec] = useState('')
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  if (ok) return <Advanced onClose={onClose} />

  const submit = async () => {
    setErr(''); setBusy(true)
    try {
      if (resetting && !(await verifyRecovery(rec))) throw new Error('Wiederherstellungsschlüssel ist ungültig.')
      if (creating || resetting) {
        if (a.length < 6) throw new Error('Mindestens 6 Zeichen.')
        if (a !== b) throw new Error('Passwörter stimmen nicht überein.')
        await setAdmin(a)
        setOk(true)
      } else if (await checkAdmin(a)) setOk(true)
      else throw new Error('Falsches Admin-Passwort.')
    } catch (e) { setErr((e as Error).message); setA('') } finally { setBusy(false) }
  }

  return (
    <Page title="Advanced Settings" onClose={onClose}>
      <div className="px-5 pt-6">
        <p className="mb-5 text-sm text-white/55">
          {creating ? 'Lege ein separates Admin-Passwort fest. Es sollte sich vom App-Passwort unterscheiden.'
            : resetting ? 'Admin-Passwort mit dem Wiederherstellungsschlüssel neu setzen.' : 'Admin-Passwort eingeben.'}
        </p>
        {resetting && <Field label="Wiederherstellungsschlüssel" value={rec} onChange={(e) => setRec(e.target.value)} />}
        <Field label={creating || resetting ? 'Neues Admin-Passwort' : 'Admin-Passwort'} type="password" value={a} onChange={(e) => setA(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submit()} />
        {(creating || resetting) && <Field label="Wiederholen" type="password" value={b} onChange={(e) => setB(e.target.value)} />}
        <ErrorNote>{err}</ErrorNote>
        <Button className="w-full" onClick={submit} disabled={busy}>{busy ? <Spinner className="h-5 w-5 border-black/20 border-t-black" /> : 'Weiter'}</Button>
        {!creating && !resetting && <button onClick={() => { setResetting(true); setErr('') }} className="mx-auto mt-5 block text-sm text-white/40">Admin-Passwort vergessen?</button>}
      </div>
    </Page>
  )
}

type Edit =
  | { kind: 'tx'; tx: Tx | null }
  | { kind: 'holding'; h: Holding | null }
  | { kind: 'point'; p: WealthPoint | null }
  | { kind: 'reset' }
  | { kind: 'adminpw' }
  | null

const OVERRIDES: [keyof Overrides, string][] = [
  ['totalWealth', 'Gesamtvermögen (€)'], ['portfolioValue', 'Depotwert (€)'], ['pnl', 'Gewinn/Verlust (€)'], ['pnlPct', 'Gewinn/Verlust (%)'],
  ['dayChange', 'Veränderung zum Vortag (€)'], ['income', 'Einnahmen im Monat (€)'], ['expense', 'Ausgaben im Monat (€)'],
]
const CATS: Category[] = ['income', 'expense', 'deposit', 'withdraw', 'transfer', 'buy', 'sell']

function Advanced({ onClose }: { onClose: () => void }) {
  const { state, update, totals } = useStore()
  const [edit, setEdit] = useState<Edit>(null)
  const [f, setF] = useState<Record<string, string>>({})
  const [flag, setFlag] = useState(true)
  const [err, setErr] = useState('')
  const [balance, setBalance] = useState('')
  const [ov, setOv] = useState<Record<string, string>>(() =>
    Object.fromEntries(OVERRIDES.map(([k]) => [k, state.overrides[k] != null ? String(state.overrides[k]).replace('.', ',') : ''])))
  const [saved, setSaved] = useState('')

  const flash = (m: string) => { setSaved(m); setTimeout(() => setSaved(''), 1800) }
  const open = (e: Edit, fields: Record<string, string> = {}) => { setF(fields); setFlag(true); setErr(''); setEdit(e) }
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF((x) => ({ ...x, [k]: e.target.value }))
  const fail = (m: string) => setErr(m)
  const num = (k: string) => parseNum(f[k] ?? '')

  const saveTx = () => {
    const amount = num('amount')
    if (amount == null) return fail('Betrag ungültig.')
    if (!f.title?.trim()) return fail('Beschreibung fehlt.')
    const d = new Date(f.date)
    if (isNaN(+d)) return fail('Datum ungültig.')
    const cur = edit?.kind === 'tx' ? edit.tx : null
    const tx: Tx = { ...(cur ?? { id: crypto.randomUUID() }), title: f.title.trim(), amount, date: d.toISOString(), category: f.category as Category, note: f.note || undefined }
    update((s) => (cur ? updateTx(s, tx, flag) : addTx(s, tx, flag)))
    setEdit(null)
  }
  const saveHolding = () => {
    const sym = (f.symbol ?? '').trim().toUpperCase()
    const qty = num('qty'), avg = num('avg'), vo = f.value?.trim() ? num('value') : null
    if (!sym) return fail('Symbol fehlt.')
    if (qty == null || qty <= 0 || avg == null || avg < 0) return fail('Stückzahl oder Einkaufspreis ungültig.')
    if (f.value?.trim() && vo == null) return fail('Wert ungültig.')
    const h: Holding = { symbol: sym, name: f.name?.trim() || sym, qty, avgPrice: avg, currency: (f.currency || 'USD').toUpperCase(), valueOverride: vo }
    update((s) => ({ ...s, holdings: [...s.holdings.filter((x) => x.symbol !== sym && x.symbol !== (edit?.kind === 'holding' ? edit.h?.symbol : '')), h] }))
    setEdit(null)
  }
  const savePoint = () => {
    const v = num('value'), c = num('cash')
    if (!/^\d{4}-\d{2}-\d{2}$/.test(f.date ?? '')) return fail('Datum ungültig.')
    if (v == null || c == null) return fail('Werte ungültig.')
    const old = edit?.kind === 'point' ? edit.p?.date : undefined
    update((s) => ({ ...s, history: [...s.history.filter((p) => p.date !== f.date && p.date !== old), { date: f.date, value: v, cash: c }].sort((a, b) => a.date.localeCompare(b.date)) }))
    setEdit(null)
  }
  const doReset = () => {
    const b = num('balance')
    if (b == null) return fail('Betrag ungültig.')
    update((s) => ({ ...s, balance: b, txs: [], holdings: [], history: [], overrides: {} }))
    setOv({}); setEdit(null); flash('Alle Finanzwerte zurückgesetzt.')
  }
  const saveAdminPw = async () => {
    if (!(await checkAdmin(f.old ?? ''))) return fail('Aktuelles Admin-Passwort ist falsch.')
    if ((f.a ?? '').length < 6 || f.a !== f.b) return fail('Neues Passwort: mindestens 6 Zeichen und identisch wiederholen.')
    await setAdmin(f.a); setEdit(null); flash('Admin-Passwort geändert.')
  }

  return (
    <Page title="Advanced Settings" onClose={onClose}>
      <div className="px-4">
        {saved && <p className="sticky top-20 z-10 mt-2 rounded-2xl bg-[#22d3a6]/15 px-4 py-3 text-sm text-[#5ee6c8] backdrop-blur">{saved}</p>}

        <Group title="Kontostand">
          <div className="flex items-end gap-2 p-4">
            <div className="flex-1"><Field label={`Aktuell ${eur(state.balance)}`} inputMode="decimal" placeholder="Neuer Kontostand" value={balance} onChange={(e) => setBalance(e.target.value)} /></div>
            <Button className="mb-3 h-12" onClick={() => { const b = parseNum(balance); if (b != null) { update((s) => ({ ...s, balance: b })); setBalance(''); flash('Kontostand gesetzt.') } }}>Setzen</Button>
          </div>
        </Group>

        <Group title="Angezeigte Werte festlegen">
          <div className="p-4">
            <p className="mb-3 text-xs text-white/45">Leer lassen für automatische Berechnung. Aktuell: Vermögen {eur(totals.total)}, Depot {eur(totals.portfolioValue)}, G/V {signed(totals.pnl)}.</p>
            {OVERRIDES.map(([k, l]) => (
              <Field key={k} label={l} inputMode="decimal" placeholder="Automatisch" value={ov[k] ?? ''} onChange={(e) => setOv((o) => ({ ...o, [k]: e.target.value }))} />
            ))}
            <Button className="w-full" onClick={() => {
              const next: Overrides = {}
              for (const [k] of OVERRIDES) { const v = parseNum(ov[k] ?? ''); next[k] = v }
              update((s) => ({ ...s, overrides: next })); flash('Werte übernommen.')
            }}>Übernehmen</Button>
          </div>
        </Group>

        <Group title={`Positionen (${state.holdings.length})`}>
          {state.holdings.map((h) => (
            <Row key={h.symbol} label={`${h.symbol} · ${qtyF(h.qty)} Stk. · Ø ${money(h.avgPrice, h.currency)}${h.valueOverride != null ? ` · Wert ${eur(h.valueOverride)}` : ''}`}
              onClick={() => open({ kind: 'holding', h }, { symbol: h.symbol, name: h.name, qty: String(h.qty), avg: String(h.avgPrice), currency: h.currency, value: h.valueOverride != null ? String(h.valueOverride) : '' })} />
          ))}
          <Row label="+ Position hinzufügen" onClick={() => open({ kind: 'holding', h: null }, { currency: 'USD' })} />
        </Group>

        <Group title={`Transaktionen (${state.txs.length})`}>
          <Row label="+ Transaktion hinzufügen" onClick={() => open({ kind: 'tx', tx: null }, { date: toLocalInput(new Date().toISOString()), category: 'income' })} />
          {state.txs.slice(0, 200).map((t) => (
            <Row key={t.id} label={`${dateF(t.date)} · ${t.title} · ${signed(t.amount)}`}
              onClick={() => open({ kind: 'tx', tx: t }, { title: t.title, amount: String(t.amount), date: toLocalInput(t.date), category: t.category, note: t.note ?? '' })} />
          ))}
        </Group>

        <Group title={`Vermögensverlauf (${state.history.length} Tage)`}>
          <Row label="+ Datenpunkt hinzufügen" onClick={() => open({ kind: 'point', p: null }, { date: today(), value: (totals.total ?? 0).toFixed(2), cash: state.balance.toFixed(2) })} />
          {[...state.history].reverse().slice(0, 200).map((p) => (
            <Row key={p.date} label={`${dateF(p.date)} · ${eur(p.value)} · Konto ${eur(p.cash)}`}
              onClick={() => open({ kind: 'point', p }, { date: p.date, value: String(p.value), cash: String(p.cash) })} />
          ))}
        </Group>

        <Group title="Zurücksetzen & Sicherheit">
          <Row label="Beispiel-Transaktionen einfügen (Kontostand bleibt)" onClick={() => { update((s) => ({ ...s, txs: [...s.txs, ...sampleTxs()].sort((a, b) => b.date.localeCompare(a.date)) })); flash('Beispiel-Transaktionen eingefügt.') }} />
          <Row label="Nur festgelegte Werte entfernen" onClick={() => { update((s) => ({ ...s, overrides: {}, holdings: s.holdings.map((h) => ({ ...h, valueOverride: null })) })); setOv({}); flash('Automatische Berechnung aktiv.') }} />
          <Row label="Alle Finanzwerte zurücksetzen…" danger onClick={() => open({ kind: 'reset' }, { balance: '0' })} />
          <Row label="Admin-Passwort ändern" onClick={() => open({ kind: 'adminpw' })} />
        </Group>
        <p className="mt-4 px-1 text-xs text-white/35">Der Hinweis „Simulation“ in der App lässt sich hier bewusst nicht ausblenden.</p>
      </div>

      <Sheet open={edit?.kind === 'tx'} onClose={() => setEdit(null)} title={edit?.kind === 'tx' && edit.tx ? 'Transaktion bearbeiten' : 'Transaktion hinzufügen'}>
        <Field label="Beschreibung" value={f.title ?? ''} onChange={set('title')} />
        <Field label="Betrag (€, negativ = Ausgang)" inputMode="decimal" value={f.amount ?? ''} onChange={set('amount')} />
        <Field label="Datum & Uhrzeit" type="datetime-local" value={f.date ?? ''} onChange={set('date')} />
        <label className="mb-3 block"><span className="mb-1.5 block text-[13px] text-white/55">Kategorie</span>
          <select value={f.category} onChange={set('category')} className="h-12 w-full rounded-2xl border border-white/10 bg-[#1f1f23] px-4 text-[16px]">
            {CATS.map((c) => <option key={c} value={c}>{c}</option>)}
          </select></label>
        <Field label="Notiz" value={f.note ?? ''} onChange={set('note')} />
        <Check on={flag} set={setFlag} label="Kontostand entsprechend anpassen" />
        <ErrorNote>{err}</ErrorNote>
        <Button className="w-full" onClick={saveTx}>Speichern</Button>
        {edit?.kind === 'tx' && edit.tx && <Button kind="danger" className="mt-3 w-full" onClick={() => { update((s) => deleteTx(s, edit.tx!.id, flag)); setEdit(null) }}>Löschen</Button>}
      </Sheet>

      <Sheet open={edit?.kind === 'holding'} onClose={() => setEdit(null)} title="Position">
        <Field label="Symbol" value={f.symbol ?? ''} onChange={set('symbol')} placeholder="z. B. AAPL" />
        <Field label="Name" value={f.name ?? ''} onChange={set('name')} />
        <Field label="Stückzahl" inputMode="decimal" value={f.qty ?? ''} onChange={set('qty')} />
        <Field label="Ø Einkaufspreis (Handelswährung)" inputMode="decimal" value={f.avg ?? ''} onChange={set('avg')} />
        <Field label="Währung" value={f.currency ?? ''} onChange={set('currency')} />
        <Field label="Positionswert in € (leer = Live-Kurs)" inputMode="decimal" value={f.value ?? ''} onChange={set('value')} />
        <ErrorNote>{err}</ErrorNote>
        <Button className="w-full" onClick={saveHolding}>Speichern</Button>
        {edit?.kind === 'holding' && edit.h && <Button kind="danger" className="mt-3 w-full" onClick={() => { update((s) => ({ ...s, holdings: s.holdings.filter((x) => x.symbol !== edit.h!.symbol) })); setEdit(null) }}>Position löschen</Button>}
      </Sheet>

      <Sheet open={edit?.kind === 'point'} onClose={() => setEdit(null)} title="Datenpunkt">
        <Field label="Datum" type="date" value={f.date ?? ''} onChange={set('date')} />
        <Field label="Gesamtvermögen (€)" inputMode="decimal" value={f.value ?? ''} onChange={set('value')} />
        <Field label="Kontostand (€)" inputMode="decimal" value={f.cash ?? ''} onChange={set('cash')} />
        <ErrorNote>{err}</ErrorNote>
        <Button className="w-full" onClick={savePoint}>Speichern</Button>
        {edit?.kind === 'point' && edit.p && <Button kind="danger" className="mt-3 w-full" onClick={() => { update((s) => ({ ...s, history: s.history.filter((p) => p.date !== edit.p!.date) })); setEdit(null) }}>Löschen</Button>}
      </Sheet>

      <Sheet open={edit?.kind === 'reset'} onClose={() => setEdit(null)} title="Alles zurücksetzen">
        <p className="mb-4 text-sm text-white/55">Löscht Transaktionen, Positionen, Verlauf und festgelegte Werte und setzt den Kontostand auf den gewünschten Betrag. Watchlist und Profil bleiben.</p>
        <Field label="Neuer Kontostand (€)" inputMode="decimal" value={f.balance ?? ''} onChange={set('balance')} />
        <ErrorNote>{err}</ErrorNote>
        <Button kind="sell" className="w-full" onClick={doReset}>Zurücksetzen</Button>
      </Sheet>

      <Sheet open={edit?.kind === 'adminpw'} onClose={() => setEdit(null)} title="Admin-Passwort ändern">
        <Field label="Aktuelles Admin-Passwort" type="password" value={f.old ?? ''} onChange={set('old')} />
        <Field label="Neues Admin-Passwort" type="password" value={f.a ?? ''} onChange={set('a')} />
        <Field label="Wiederholen" type="password" value={f.b ?? ''} onChange={set('b')} />
        <ErrorNote>{err}</ErrorNote>
        <Button className="w-full" onClick={saveAdminPw}>Speichern</Button>
      </Sheet>
    </Page>
  )
}

const toLocalInput = (iso: string) => { const d = new Date(iso); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16) }
const Check = ({ on, set, label }: { on: boolean; set: (v: boolean) => void; label: string }) => (
  <label className="mb-4 flex items-center gap-3 text-[15px]"><input type="checkbox" checked={on} onChange={(e) => set(e.target.checked)} className="h-5 w-5 accent-[#22d3a6]" />{label}</label>
)
