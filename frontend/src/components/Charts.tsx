import { Area, AreaChart, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, YAxis } from 'recharts'

type Pt = { t: number; v: number }

/** Thin white line for the home hero (wealth history). */
export function HeroLine({ data }: { data: Pt[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 8, bottom: 8, left: 0, right: 0 }}>
        <YAxis hide domain={['dataMin', 'dataMax']} />
        <Tooltip
          cursor={{ stroke: 'rgba(255,255,255,.35)', strokeWidth: 1 }}
          content={({ active, payload }) => active && payload?.[0] ? (
            <div className="rounded-xl bg-black/70 px-3 py-1.5 text-xs backdrop-blur">
              <div className="font-semibold">{(payload[0].value as number).toLocaleString('de-DE', { style: 'currency', currency: 'EUR' })}</div>
              <div className="text-white/60">{new Date((payload[0].payload as Pt).t).toLocaleDateString('de-DE')}</div>
            </div>
          ) : null}
        />
        <Line type="monotone" dataKey="v" stroke="#fff" strokeWidth={2.5} dot={false} isAnimationActive animationDuration={700} />
      </LineChart>
    </ResponsiveContainer>
  )
}

/** Large interactive price chart for the detail page. */
export function PriceChart({ data, currency, intraday, onHover }: { data: Pt[]; currency: string; intraday: boolean; onHover?: (p: Pt | null) => void }) {
  const up = data.length > 1 && data.at(-1)!.v >= data[0].v
  const color = up ? '#22d3a6' : '#ff5a6b'
  const fmt = (t: number) => new Date(t).toLocaleString('de-DE', intraday ? { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' } : { day: '2-digit', month: 'short', year: 'numeric' })
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart
        data={data}
        margin={{ top: 10, bottom: 0, left: 0, right: 0 }}
        onMouseMove={(s) => { const i = Number(s?.activeTooltipIndex); onHover?.(Number.isFinite(i) ? data[i] ?? null : null) }}
        onMouseLeave={() => onHover?.(null)}
      >
        <defs>
          <linearGradient id="pc-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={color} stopOpacity={0.35} /><stop offset="1" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <YAxis hide domain={['dataMin', 'dataMax']} />
        {data.length > 0 && <ReferenceLine y={data[0].v} stroke="rgba(255,255,255,.25)" strokeDasharray="2 4" />}
        <Tooltip
          cursor={{ stroke: 'rgba(255,255,255,.4)', strokeWidth: 1 }}
          content={({ active, payload }) => active && payload?.[0] ? (
            <div className="rounded-xl bg-[#232327] px-3 py-1.5 text-xs shadow-lg">
              <div className="font-semibold">{(payload[0].value as number).toLocaleString('de-DE', { style: 'currency', currency })}</div>
              <div className="text-white/55">{fmt((payload[0].payload as Pt).t)}</div>
            </div>
          ) : null}
        />
        <Area type="monotone" dataKey="v" stroke={color} strokeWidth={2} fill="url(#pc-fill)" isAnimationActive animationDuration={500} />
      </AreaChart>
    </ResponsiveContainer>
  )
}
