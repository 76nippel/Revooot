type P = { className?: string }
const S = ({ className = 'w-5 h-5', children }: P & { children: React.ReactNode }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>{children}</svg>
)
export const IconSearch = (p: P) => <S {...p}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></S>
export const IconDown = (p: P) => <S {...p}><path d="M12 4v15M6 13l6 6 6-6" /></S>
export const IconUp = (p: P) => <S {...p}><path d="M12 20V5M6 11l6-6 6 6" /></S>
export const IconSwap = (p: P) => <S {...p}><path d="M7 4v15M3 8l4-4 4 4M17 20V5M13 16l4 4 4-4" /></S>
export const IconPlus = (p: P) => <S {...p}><path d="M12 5v14M5 12h14" /></S>
export const IconBack = (p: P) => <S {...p}><path d="M19 12H5M11 6l-6 6 6 6" /></S>
export const IconClose = (p: P) => <S {...p}><path d="M6 6l12 12M18 6 6 18" /></S>
export const IconChevron = (p: P) => <S {...p}><path d="m9 6 6 6-6 6" /></S>
export const IconTrend = (p: P) => <S {...p}><path d="m3 17 6-6 4 4 8-8M15 7h6v6" /></S>
export const IconLock = (p: P) => <S {...p}><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></S>
export const IconFace = (p: P) => <S {...p}><path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M9 9v1M15 9v1M12 9v4h-1M9 16c1.5 1 4.5 1 6 0" /></S>
export const IconTrash = (p: P) => <S {...p}><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></S>
export const IconRefresh = (p: P) => <S {...p}><path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7" /></S>
export const IconSort = (p: P) => <S {...p}><path d="M7 4v16M3 16l4 4 4-4M14 6h7M14 12h5M14 18h3" /></S>
export const IconStar = ({ filled, ...p }: P & { filled?: boolean }) => (
  <S {...p}><path fill={filled ? 'currentColor' : 'none'} d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z" /></S>
)
export const IconActivity = (p: P) => <S {...p}><path d="M7 4v16M3 8l4-4 4 4M17 20V4M13 16l4 4 4-4" /></S>
