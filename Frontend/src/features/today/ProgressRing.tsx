const C = 2 * Math.PI * 19

export function ProgressRing({ done, total }: { done: number; total: number }) {
  const frac = total ? done / total : 0
  return (
    <div className="meter">
      <svg viewBox="0 0 46 46" aria-hidden>
        <circle cx="23" cy="23" r="19" fill="none" stroke="color-mix(in srgb, var(--ink) 14%, transparent)" strokeWidth="5" />
        <circle className="arc" cx="23" cy="23" r="19" fill="none" stroke="var(--ink)" strokeWidth="5" strokeLinecap="round"
          transform="rotate(-90 23 23)" strokeDasharray={C} strokeDashoffset={C * (1 - frac)} />
      </svg>
      <p><strong>{done} of {total}</strong>done today</p>
    </div>
  )
}
