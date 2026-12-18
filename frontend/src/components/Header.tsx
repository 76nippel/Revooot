import { useStore } from '../lib/store'
import { IconSearch } from './Icons'
import { SimBadge } from './SimBadge'

export function Avatar({ size = 'w-10 h-10' }: { size?: string }) {
  const { state } = useStore()
  const initials = state.profile.name.split(/\s+/).filter(Boolean).map((p) => p[0]).slice(0, 2).join('').toUpperCase() || '·'
  return (
    <span className={`${size} grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#ffcf9e] via-[#b9a6ff] to-[#5ee6c8] text-sm font-bold text-black`}>
      {initials}
    </span>
  )
}

export function Header({ onProfile, onSearch, glass }: { onProfile: () => void; onSearch: () => void; glass?: boolean }) {
  return (
    <div className="flex items-center gap-3 px-4 pt-[calc(env(safe-area-inset-top)+10px)] pb-2">
      <button onClick={onProfile} aria-label="Profil und Einstellungen" className="active:scale-95 transition"><Avatar /></button>
      <button
        onClick={onSearch}
        className={`flex h-10 min-w-0 flex-1 items-center gap-2 rounded-full px-4 text-left text-[15px] text-white/70 transition active:scale-[.99] ${glass ? 'bg-white/20 backdrop-blur-xl' : 'bg-[#1c1c1f]'}`}
      >
        <IconSearch className="h-5 w-5 shrink-0" /> Suchen
      </button>
      <SimBadge />
    </div>
  )
}
