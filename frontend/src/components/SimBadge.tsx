/** Always-visible marker. Deliberately not configurable anywhere in the app. */
export function SimBadge() {
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-300/40 bg-black/40 px-2 py-0.5 text-[11px] font-semibold text-amber-200 backdrop-blur">
      <span className="h-1.5 w-1.5 rounded-full bg-amber-300" />Simulation
    </span>
  )
}
