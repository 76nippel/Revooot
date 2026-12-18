import { IconActivity, IconTrend } from './Icons'
import { Logo } from './Logo'

export type Tab = 'home' | 'invest' | 'activity'
export function BottomNav({ tab, onTab }: { tab: Tab; onTab: (t: Tab) => void }) {
  const item = (t: Tab, label: string, icon: React.ReactNode) => (
    <button onClick={() => onTab(t)} className={`flex flex-1 flex-col items-center gap-1 pt-2 text-[11px] font-medium transition ${tab === t ? 'text-[#8f8cff]' : 'text-white/55'}`}>
      {icon}{label}
    </button>
  )
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 mx-auto flex max-w-[480px] border-t border-white/5 bg-black/70 pb-[max(env(safe-area-inset-bottom),10px)] backdrop-blur-2xl">
      {item('home', 'Home', <Logo className="h-6 w-6" />)}
      {item('invest', 'Invest', <IconTrend className="h-6 w-6" />)}
      {item('activity', 'Activity', <IconActivity className="h-6 w-6" />)}
    </nav>
  )
}
