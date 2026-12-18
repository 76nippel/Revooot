/** Orvane mark: bold "O" with an open notch and a satellite dot. Takes the current text color. */
export function Logo({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-label="Orvane">
      <path d="M37.59 17.66A15 15 0 1 1 30.34 10.41" fill="none" stroke="currentColor" strokeWidth="7" />
      <circle cx="35.3" cy="12.7" r="3.6" fill="currentColor" />
    </svg>
  )
}
