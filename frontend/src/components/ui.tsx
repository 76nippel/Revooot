import { useEffect, useState, type ReactNode } from 'react'
import { IconClose } from './Icons'

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title?: string; children: ReactNode }) {
  const [show, setShow] = useState(open)
  useEffect(() => { if (open) setShow(true); else { const t = setTimeout(() => setShow(false), 250); return () => clearTimeout(t) } }, [open])
  if (!show) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="dialog" aria-modal>
      <div onClick={onClose} className={`absolute inset-0 bg-black/60 backdrop-blur-sm ${open ? 'anim-fade' : 'opacity-0 transition-opacity duration-200'}`} />
      <div className={`relative max-h-[92dvh] w-full max-w-[480px] overflow-y-auto rounded-t-[28px] border-t border-white/10 bg-[#141416] px-5 pt-3 pb-[calc(env(safe-area-inset-bottom)+20px)] ${open ? 'anim-sheet' : 'translate-y-full transition-transform duration-200'}`}>
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20" />
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button onClick={onClose} aria-label="Schließen" className="grid h-8 w-8 place-items-center rounded-full bg-white/10"><IconClose className="h-4 w-4" /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

/** Full-screen page that slides in over the tabs. */
export function Page({ children, onClose, title, right }: { children: ReactNode; onClose?: () => void; title?: string; right?: ReactNode }) {
  return (
    <div className="anim-page fixed inset-0 z-40 mx-auto max-w-[480px] overflow-y-auto bg-black pb-[calc(env(safe-area-inset-bottom)+24px)]">
      {title !== undefined && (
        <div className="sticky top-0 z-10 flex items-center gap-3 bg-black/80 px-4 pt-[calc(env(safe-area-inset-top)+10px)] pb-3 backdrop-blur-xl">
          <button onClick={onClose} className="grid h-9 w-9 place-items-center rounded-full bg-white/10" aria-label="Zurück">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2}><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
          </button>
          <h1 className="flex-1 truncate text-lg font-semibold">{title}</h1>
          {right}
        </div>
      )}
      {children}
    </div>
  )
}

export const Card = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <div className={`rounded-3xl bg-[#141416] ${className}`}>{children}</div>
)

export function Field({ label, hint, ...p }: React.InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string }) {
  return (
    <label className="mb-3 block">
      <span className="mb-1.5 block text-[13px] text-white/55">{label}</span>
      <input {...p} className="h-12 w-full rounded-2xl border border-white/10 bg-[#1f1f23] px-4 text-[16px] outline-none transition focus:border-[#8f8cff]" />
      {hint && <span className="mt-1 block text-xs text-white/40">{hint}</span>}
    </label>
  )
}

type BtnKind = 'primary' | 'secondary' | 'buy' | 'sell' | 'danger'
const kinds: Record<BtnKind, string> = {
  primary: 'bg-white text-black',
  secondary: 'bg-[#2a2a2e] text-white',
  buy: 'bg-[#1cc39a] text-black',
  sell: 'bg-[#f0475a] text-white',
  danger: 'bg-[#f0475a]/15 text-[#ff6b7a]',
}
export function Button({ kind = 'primary', className = '', ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { kind?: BtnKind }) {
  return <button {...p} className={`h-13 rounded-full px-5 text-[16px] font-semibold transition active:scale-[.98] disabled:opacity-40 ${kinds[kind]} ${className}`} />
}

export const ErrorNote = ({ children }: { children: ReactNode }) =>
  children ? <p className="mb-3 rounded-2xl bg-[#f0475a]/12 px-4 py-3 text-sm text-[#ff8794]">{children}</p> : null

export const Spinner = ({ className = 'h-5 w-5' }: { className?: string }) => (
  <span className={`inline-block animate-spin rounded-full border-2 border-white/20 border-t-white ${className}`} />
)

export const Skeleton = ({ className = '' }: { className?: string }) => <div className={`animate-pulse rounded-xl bg-white/8 ${className}`} />

export function Change({ value, pct: p, suffix }: { value?: string; pct: number | null | undefined; suffix?: string }) {
  if (p == null || !isFinite(p)) return <span className="text-white/45">{value ?? '–'}</span>
  const up = p >= 0
  return (
    <span className="inline-flex items-center gap-1.5">
      {value && <span>{value}</span>}
      <span className={`inline-flex items-center gap-1 ${up ? 'text-[#22d3a6]' : 'text-[#ff5a6b]'}`}>
        <svg viewBox="0 0 10 8" className={`h-2 w-2.5 ${up ? '' : 'rotate-180'}`}><path d="M5 0 10 8H0z" fill="currentColor" /></svg>
        {Math.abs(p).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} %
      </span>
      {suffix && <span className="text-white/70">{suffix}</span>}
    </span>
  )
}

export function Segmented<T extends string>({ value, options, onChange, className = '' }: { value: T; options: readonly T[] | { v: T; l: string }[]; onChange: (v: T) => void; className?: string }) {
  const opts = (options as (T | { v: T; l: string })[]).map((o) => (typeof o === 'string' ? { v: o, l: o } : o))
  return (
    <div className={`flex gap-1 rounded-full bg-[#1c1c1f] p-1 ${className}`}>
      {opts.map((o) => (
        <button key={o.v} onClick={() => onChange(o.v)} className={`flex-1 rounded-full px-2 py-1.5 text-[13px] font-medium transition ${value === o.v ? 'bg-[#3a3a40] text-white' : 'text-white/55'}`}>{o.l}</button>
      ))}
    </div>
  )
}
