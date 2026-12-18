import { useState } from 'react'
import { Logo } from '../components/Logo'
import { IconFace } from '../components/Icons'
import { Button, ErrorNote, Spinner } from '../components/ui'
import { cryptoAvailable } from '../lib/crypto'
import { sampleTxs } from '../lib/sample'
import { initialState, type AppState } from '../lib/types'
import {
  bioEnrolled, createVault, loadVault, readState, resetWithRecovery, unlockWithBio, unlockWithPassword, wipeVault, type Session,
} from '../lib/vault'

type Mode = 'unlock' | 'setup' | 'recovery' | 'reset'
const FAIL_KEY = 'orvane.fails'

export function Lock({ onUnlocked }: { onUnlocked: (s: Session, state: AppState) => void }) {
  const [mode, setMode] = useState<Mode>(loadVault() ? 'unlock' : 'setup')
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [name, setName] = useState('')
  const [rec, setRec] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [pending, setPending] = useState<{ s: Session; st: AppState; key: string } | null>(null)
  const [shake, setShake] = useState(0)

  if (!cryptoAvailable()) return (
    <Shell>
      <p className="max-w-xs text-center text-sm text-white/60">
        Für die Verschlüsselung braucht die App eine sichere Verbindung (HTTPS oder localhost). Bitte über die HTTPS-Adresse öffnen, siehe README.
      </p>
    </Shell>
  )

  const fail = (m: string) => { setErr(m); setShake((n) => n + 1); setBusy(false) }
  const run = async (fn: () => Promise<void>) => { setErr(''); setBusy(true); try { await fn() } catch (e) { fail((e as Error).message || 'Fehlgeschlagen') } }

  const unlock = () => run(async () => {
    const f = JSON.parse(localStorage.getItem(FAIL_KEY) || '{"n":0,"until":0}')
    if (Date.now() < f.until) return fail(`Zu viele Versuche. Bitte ${Math.ceil((f.until - Date.now()) / 1000)} s warten.`)
    try {
      const s = await unlockWithPassword(pw)
      localStorage.removeItem(FAIL_KEY)
      onUnlocked(s, await readState(s))
    } catch {
      const n = f.n + 1
      localStorage.setItem(FAIL_KEY, JSON.stringify({ n, until: n >= 5 ? Date.now() + Math.min(2 ** (n - 5) * 30_000, 3_600_000) : 0 }))
      setPw('')
      fail('Falsches Passwort.')
    }
  })

  const bio = () => run(async () => { const s = await unlockWithBio(); onUnlocked(s, await readState(s)) })

  const setup = () => run(async () => {
    if (pw.length < 6) return fail('Mindestens 6 Zeichen.')
    if (pw !== pw2) return fail('Passwörter stimmen nicht überein.')
    const txs = sampleTxs()
    const st = { ...initialState(name.trim()), txs, balance: Math.round(txs.reduce((a, t) => a + t.amount, 2500) * 100) / 100 }
    const { recovery, session } = await createVault(pw, st)
    setPending({ s: session, st, key: recovery }); setMode('recovery'); setBusy(false)
  })

  const reset = () => run(async () => {
    if (pw.length < 6) return fail('Neues Passwort: mindestens 6 Zeichen.')
    if (pw !== pw2) return fail('Passwörter stimmen nicht überein.')
    let s: Session
    try { s = await resetWithRecovery(rec, pw) } catch { return fail('Wiederherstellungsschlüssel ist ungültig.') }
    localStorage.removeItem(FAIL_KEY)
    onUnlocked(s, await readState(s))
  })

  const input = (v: string, set: (s: string) => void, ph: string, type = 'password', enter?: () => void) => (
    <input
      type={type} value={v} placeholder={ph} autoComplete={type === 'password' ? 'current-password' : 'off'}
      onChange={(e) => set(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && enter?.()}
      className="mb-3 h-13 w-full rounded-2xl border border-white/10 bg-white/[.06] px-4 text-center text-[17px] tracking-wide outline-none backdrop-blur transition placeholder:text-white/30 focus:border-white/30"
    />
  )

  return (
    <Shell>
      <div key={shake} className={`w-full max-w-xs ${shake ? 'anim-shake' : ''}`}>
        {mode === 'unlock' && <>
          <p className="mb-6 text-center text-white/55">Gib dein Passwort ein</p>
          {input(pw, setPw, 'Passwort oder PIN', 'password', unlock)}
          <ErrorNote>{err}</ErrorNote>
          <Button className="w-full" onClick={unlock} disabled={busy || !pw}>{busy ? <Spinner className="h-5 w-5 border-black/20 border-t-black" /> : 'Entsperren'}</Button>
          {bioEnrolled() && (
            <button onClick={bio} className="mx-auto mt-5 flex items-center gap-2 text-[15px] text-white/80"><IconFace className="h-6 w-6" /> Mit Face ID entsperren</button>
          )}
          <button onClick={() => { setMode('reset'); setPw(''); setErr('') }} className="mx-auto mt-6 block text-sm text-white/40">Passwort vergessen?</button>
        </>}

        {mode === 'setup' && <>
          <p className="mb-6 text-center text-white/55">Willkommen. Lege dein Passwort fest.</p>
          {input(name, setName, 'Dein Name (optional)', 'text')}
          {input(pw, setPw, 'Neues Passwort oder PIN')}
          {input(pw2, setPw2, 'Wiederholen', 'password', setup)}
          <ErrorNote>{err}</ErrorNote>
          <Button className="w-full" onClick={setup} disabled={busy}>{busy ? <Spinner className="h-5 w-5 border-black/20 border-t-black" /> : 'Weiter'}</Button>
          <p className="mt-4 text-center text-xs text-white/35">Das Passwort wird nie gespeichert. Es entschlüsselt deine Daten nur auf diesem Gerät.</p>
        </>}

        {mode === 'recovery' && pending && <>
          <p className="mb-3 text-center text-white/70">Dein Wiederherstellungsschlüssel</p>
          <div className="mb-3 select-all rounded-2xl bg-white/[.06] p-4 text-center font-mono text-[15px] leading-7 tracking-wider">{pending.key}</div>
          <p className="mb-5 text-center text-xs text-white/45">Notiere ihn offline. Nur damit kannst du ein vergessenes Passwort zurücksetzen, ohne deine Daten zu verlieren. Er wird nicht erneut angezeigt.</p>
          <Button className="w-full" onClick={() => onUnlocked(pending.s, pending.st)}>Ich habe ihn notiert</Button>
        </>}

        {mode === 'reset' && <>
          <p className="mb-6 text-center text-white/55">Passwort mit Wiederherstellungsschlüssel zurücksetzen</p>
          {input(rec, setRec, 'XXXX-XXXX-…', 'text')}
          {input(pw, setPw, 'Neues Passwort')}
          {input(pw2, setPw2, 'Wiederholen', 'password', reset)}
          <ErrorNote>{err}</ErrorNote>
          <Button className="w-full" onClick={reset} disabled={busy}>{busy ? <Spinner className="h-5 w-5 border-black/20 border-t-black" /> : 'Zurücksetzen'}</Button>
          <button onClick={() => { setMode('unlock'); setErr(''); setPw(''); setPw2('') }} className="mx-auto mt-5 block text-sm text-white/50">Abbrechen</button>
          <button
            onClick={() => { if (prompt('Ohne Schlüssel lassen sich die Daten nicht entschlüsseln. Zum endgültigen Löschen aller Daten "LÖSCHEN" eingeben:') === 'LÖSCHEN') { wipeVault(); localStorage.removeItem(FAIL_KEY); setMode('setup'); setErr('') } }}
            className="mx-auto mt-8 block text-xs text-[#ff6b7a]/70"
          >Schlüssel verloren? Alle Daten löschen und neu beginnen</button>
        </>}
      </div>
    </Shell>
  )
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-black px-6 pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)]">
      <div className="lock-glow pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[520px] rounded-full" />
      <div className="relative mb-10 flex flex-col items-center">
        <div className="anim-float"><Logo className="h-20 w-20" /></div>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">Orvane</h1>
      </div>
      <div className="relative flex w-full flex-col items-center">{children}</div>
    </div>
  )
}
