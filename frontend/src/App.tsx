import { useCallback, useState } from 'react'
import { BottomNav, type Tab } from './components/BottomNav'
import { TxSheet } from './components/TxSheet'
import { StoreProvider, useStore } from './lib/store'
import type { AppState } from './lib/types'
import type { Session } from './lib/vault'
import { Activity } from './screens/Activity'
import { AdvancedGate } from './screens/Advanced'
import { Home } from './screens/Home'
import { Invest } from './screens/Invest'
import { Lock } from './screens/Lock'
import { Search } from './screens/Search'
import { Settings } from './screens/Settings'
import { StockDetail } from './screens/StockDetail'

export default function App() {
  const [auth, setAuth] = useState<{ session: Session; state: AppState } | null>(null)
  const lock = useCallback(() => setAuth(null), [])
  if (!auth) return <Lock onUnlocked={(session, state) => setAuth({ session, state })} />
  return (
    <StoreProvider session={auth.session} initial={auth.state} onLock={lock}>
      <Shell session={auth.session} />
    </StoreProvider>
  )
}

type Go = 'settings' | 'search' | 'activity' | { symbol: string; name?: string } | { tx: string }

function Shell({ session }: { session: Session }) {
  const { state } = useStore()
  const [tab, setTab] = useState<Tab>('home')
  const [detail, setDetail] = useState<{ symbol: string; name: string } | null>(null)
  const [tx, setTx] = useState<string | null>(null)
  const [settings, setSettings] = useState(false)
  const [advanced, setAdvanced] = useState(false)
  const [search, setSearch] = useState(false)

  const nameOf = (s: string) => state.holdings.find((h) => h.symbol === s)?.name ?? state.watchlist.find((w) => w.symbol === s)?.name ?? s
  const go = (to: Go) => {
    if (to === 'settings') setSettings(true)
    else if (to === 'search') setSearch(true)
    else if (to === 'activity') setTab('activity')
    else if ('tx' in to) setTx(to.tx)
    else setDetail({ symbol: to.symbol, name: to.name ?? nameOf(to.symbol) })
  }

  return (
    <div className="mx-auto min-h-dvh max-w-[480px] bg-black">
      <div key={tab} className="anim-fade">
        {tab === 'home' && <Home go={go} />}
        {tab === 'invest' && <Invest go={go} />}
        {tab === 'activity' && <Activity go={go} />}
      </div>
      <BottomNav tab={tab} onTab={(t) => { setTab(t); window.scrollTo(0, 0) }} />
      {search && <Search onClose={() => setSearch(false)} onOpen={(symbol, name) => go({ symbol, name })} />}
      {detail && <StockDetail key={detail.symbol} {...detail} onClose={() => setDetail(null)} onTx={setTx} />}
      {settings && <Settings session={session} onClose={() => setSettings(false)} onAdvanced={() => setAdvanced(true)} />}
      {advanced && <AdvancedGate onClose={() => setAdvanced(false)} />}
      <TxSheet id={tx} onClose={() => setTx(null)} />
    </div>
  )
}
