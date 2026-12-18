import { useRef, useState } from 'react'
import { Avatar } from '../components/Header'
import { IconChevron } from '../components/Icons'
import { Logo } from '../components/Logo'
import { Button, Card, ErrorNote, Field, Page, Segmented, Sheet } from '../components/ui'
import { useStore } from '../lib/store'
import {
  bioEnrolled, changePassword, enrollBio, exportBackup, importBackup, removeBio, unlockWithPassword, wipeVault, type Session,
} from '../lib/vault'

type S = 'pw' | 'export' | 'import' | null

export function Settings({ session, onClose, onAdvanced }: { session: Session; onClose: () => void; onAdvanced: () => void }) {
  const { state, update, lock } = useStore()
  const [sheet, setSheet] = useState<S>(null)
  const [a, setA] = useState(''), [b, setB] = useState(''), [c, setC] = useState('')
  const [err, setErr] = useState(''), [msg, setMsg] = useState('')
  const [bio, setBio] = useState(bioEnrolled())
  const [taps, setTaps] = useState(0)
  const file = useRef<HTMLInputElement>(null)
  const [fileText, setFileText] = useState('')

  const openSheet = (s: S) => { setA(''); setB(''); setC(''); setErr(''); setSheet(s) }
  const guard = async (fn: () => Promise<void>) => { setErr(''); try { await fn() } catch (e) { setErr((e as Error).message || 'Fehlgeschlagen') } }

  const savePw = () => guard(async () => {
    try { await unlockWithPassword(a) } catch { throw new Error('Aktuelles Passwort ist falsch.') }
    if (b.length < 6) throw new Error('Mindestens 6 Zeichen.')
    if (b !== c) throw new Error('Passwörter stimmen nicht überein.')
    await changePassword(session, b)
    setSheet(null); setMsg('Passwort geändert.')
  })

  const toggleBio = () => guard(async () => {
    if (bio) { removeBio(); setBio(false); return }
    await enrollBio(session, state.profile.name)
    setBio(true); setMsg('Face ID aktiviert.')
  }).then(() => { if (!bioEnrolled()) setBio(false) })

  const doExport = () => guard(async () => {
    if (a.length < 6) throw new Error('Backup-Passwort: mindestens 6 Zeichen.')
    if (a !== b) throw new Error('Passwörter stimmen nicht überein.')
    const blob = new Blob([await exportBackup(state, a)], { type: 'application/json' })
    const el = document.createElement('a')
    el.href = URL.createObjectURL(blob)
    el.download = `orvane-backup-${new Date().toLocaleDateString('sv-SE')}.orvbackup`
    el.click()
    setTimeout(() => URL.revokeObjectURL(el.href), 5000)
    setSheet(null); setMsg('Verschlüsseltes Backup erstellt.')
  })

  const doImport = () => guard(async () => {
    if (!fileText) throw new Error('Bitte eine Backup-Datei wählen.')
    let st
    try { st = await importBackup(fileText, a) } catch (e) { throw new Error((e as Error).message.startsWith('Keine') ? (e as Error).message : 'Falsches Backup-Passwort oder beschädigte Datei.') }
    update(() => st)
    setSheet(null); setMsg('Backup wiederhergestellt.')
  })

  const versionTap = () => { const n = taps + 1; setTaps(n); if (n >= 5) { setTaps(0); onAdvanced() } }

  return (
    <Page title="Profil & Einstellungen" onClose={onClose}>
      <div className="px-4">
        <Card className="flex items-center gap-4 p-4">
          <Avatar size="w-14 h-14" />
          <input
            value={state.profile.name} placeholder="Dein Name"
            onChange={(e) => update((s) => ({ ...s, profile: { ...s.profile, name: e.target.value } }))}
            className="min-w-0 flex-1 bg-transparent text-xl font-semibold outline-none placeholder:text-white/30"
          />
        </Card>
        {msg && <p className="mt-3 rounded-2xl bg-[#22d3a6]/12 px-4 py-3 text-sm text-[#5ee6c8]">{msg}</p>}

        <Group title="Sicherheit">
          <Row label="Passwort ändern" onClick={() => openSheet('pw')} />
          <Row label="Face ID / Touch ID" right={<Toggle on={bio} />} onClick={toggleBio} />
          <div className="px-4 py-3">
            <div className="mb-2 text-[15px]">Automatisch sperren nach</div>
            <Segmented value={String(state.autoLockMin)} onChange={(v) => update((s) => ({ ...s, autoLockMin: Number(v) }))}
              options={[{ v: '1', l: '1 min' }, { v: '2', l: '2 min' }, { v: '5', l: '5 min' }, { v: '15', l: '15 min' }]} />
          </div>
          <Row label="Jetzt sperren" onClick={lock} />
        </Group>
        {err && !sheet && <div className="mt-3"><ErrorNote>{err}</ErrorNote></div>}

        <Group title="Datensicherung">
          <Row label="Verschlüsseltes Backup exportieren" onClick={() => openSheet('export')} />
          <Row label="Backup wiederherstellen" onClick={() => { openSheet('import'); setFileText('') }} />
        </Group>

        <Group title="Rechtliches & Technik">
          <div className="space-y-2 px-4 py-4 text-[13px] leading-relaxed text-white/55">
            <p><b className="text-white/80">Orvane ist eine private Simulation.</b> Die App ist keine Bank und mit keinem echten Bankkonto, Zahlungsdienst oder Broker verbunden. Alle Kontostände, Transaktionen, Überweisungen und Orders sind simuliert. Es wird kein echtes Geld bewegt.</p>
            <p>Kursdaten: Yahoo Finance über die Open-Source-Bibliothek yfinance. Die Daten können verzögert sein und sind keine garantierten Echtzeitkurse. Keine Anlageberatung.</p>
            <p>Datenschutz: Alle Finanzdaten bleiben verschlüsselt auf diesem Gerät (AES-256-GCM, Schlüssel aus PBKDF2-SHA-256). An den Server werden nur Börsenkürzel für Kursabfragen gesendet.</p>
          </div>
          <button onClick={versionTap} className="flex w-full items-center gap-3 px-4 py-3 text-left">
            <Logo className="h-6 w-6" /><span className="flex-1 text-[15px]">Orvane</span><span className="text-[15px] text-white/40">Version 1.0.0</span>
          </button>
        </Group>

        <Button kind="danger" className="mt-6 w-full" onClick={() => {
          if (prompt('Alle Daten auf diesem Gerät endgültig löschen? Zum Bestätigen "LÖSCHEN" eingeben:') === 'LÖSCHEN') { wipeVault(); location.reload() }
        }}>Alle Daten löschen</Button>
      </div>

      <Sheet open={sheet === 'pw'} onClose={() => setSheet(null)} title="Passwort ändern">
        <Field label="Aktuelles Passwort" type="password" value={a} onChange={(e) => setA(e.target.value)} />
        <Field label="Neues Passwort" type="password" value={b} onChange={(e) => setB(e.target.value)} />
        <Field label="Wiederholen" type="password" value={c} onChange={(e) => setC(e.target.value)} />
        <ErrorNote>{err}</ErrorNote>
        <Button className="w-full" onClick={savePw}>Speichern</Button>
      </Sheet>

      <Sheet open={sheet === 'export'} onClose={() => setSheet(null)} title="Backup exportieren">
        <p className="mb-4 text-sm text-white/55">Das Backup wird mit einem eigenen Passwort verschlüsselt. Ohne dieses Passwort lässt es sich nicht öffnen.</p>
        <Field label="Backup-Passwort" type="password" value={a} onChange={(e) => setA(e.target.value)} />
        <Field label="Wiederholen" type="password" value={b} onChange={(e) => setB(e.target.value)} />
        <ErrorNote>{err}</ErrorNote>
        <Button className="w-full" onClick={doExport}>Exportieren</Button>
      </Sheet>

      <Sheet open={sheet === 'import'} onClose={() => setSheet(null)} title="Backup wiederherstellen">
        <p className="mb-4 text-sm text-white/55">Ersetzt alle aktuellen Daten durch den Inhalt des Backups.</p>
        <input ref={file} type="file" accept=".orvbackup,application/json" className="hidden"
          onChange={async (e) => { const f = e.target.files?.[0]; if (f) setFileText(await f.text()) }} />
        <Button kind="secondary" className="mb-3 w-full" onClick={() => file.current?.click()}>{fileText ? 'Datei gewählt ✓' : 'Datei wählen'}</Button>
        <Field label="Backup-Passwort" type="password" value={a} onChange={(e) => setA(e.target.value)} />
        <ErrorNote>{err}</ErrorNote>
        <Button className="w-full" onClick={doImport}>Wiederherstellen</Button>
      </Sheet>
    </Page>
  )
}

export const Group = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div className="mt-6">
    <div className="mb-2 px-1 text-[13px] font-medium text-white/45">{title}</div>
    <Card className="divide-y divide-white/5 overflow-hidden">{children}</Card>
  </div>
)
export const Row = ({ label, right, onClick, danger }: { label: string; right?: React.ReactNode; onClick?: () => void; danger?: boolean }) => (
  <button onClick={onClick} className={`flex w-full items-center gap-3 px-4 py-3.5 text-left text-[15px] active:bg-white/5 ${danger ? 'text-[#ff6b7a]' : ''}`}>
    <span className="flex-1">{label}</span>{right ?? <IconChevron className="h-4 w-4 text-white/30" />}
  </button>
)
const Toggle = ({ on }: { on: boolean }) => (
  <span className={`relative h-7 w-12 rounded-full transition ${on ? 'bg-[#22d3a6]' : 'bg-white/15'}`}>
    <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${on ? 'left-[22px]' : 'left-0.5'}`} />
  </span>
)
