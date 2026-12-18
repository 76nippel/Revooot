const palette = ['#f7931a', '#627eea', '#22c55e', '#e6007a', '#14b8a6', '#2775ca', '#a855f7', '#f43f5e', '#0ea5e9', '#eab308']
/** Neutral monogram (no third-party logos are loaded). */
export function AssetIcon({ symbol, size = 'w-11 h-11' }: { symbol: string; size?: string }) {
  const clean = symbol.replace(/[^A-Z]/gi, '')
  const idx = [...symbol].reduce((a, c) => a + c.charCodeAt(0), 0) % palette.length
  const isIndex = symbol.startsWith('^')
  return (
    <span className={`${size} grid shrink-0 place-items-center rounded-full text-[13px] font-bold text-white`} style={{ background: isIndex ? 'linear-gradient(135deg,#3b3b44,#1f1f25)' : palette[idx] }}>
      {isIndex ? <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2.2}><path d="m3 17 6-6 4 4 8-8" /></svg> : clean.slice(0, 2)}
    </span>
  )
}
