export type Theme = 'light' | 'dark'
const KEY = 'tb.theme'

function stored(): Theme | null {
  try {
    const t = localStorage.getItem(KEY)
    return t === 'light' || t === 'dark' ? t : null
  } catch {
    return null
  }
}

export function getTheme(): Theme {
  const set = document.documentElement.dataset.theme
  if (set === 'light' || set === 'dark') return set
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function initTheme(): void {
  const t = stored()
  if (t) document.documentElement.dataset.theme = t
}

type VT = { startViewTransition?: (cb: () => void) => { ready: Promise<void> } }

/** swaps the theme, with a circular reveal from origin when the browser can do it */
export function setTheme(t: Theme, origin?: { x: number; y: number }): void {
  const apply = () => {
    document.documentElement.dataset.theme = t
    try {
      localStorage.setItem(KEY, t)
    } catch {
      /* ignore */
    }
  }
  const doc = document as unknown as VT
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  if (!doc.startViewTransition || reduce || !origin) return apply()
  const r = Math.hypot(window.innerWidth, window.innerHeight)
  doc.startViewTransition(apply).ready.then(() => {
    document.documentElement.animate(
      { clipPath: [`circle(0 at ${origin.x}px ${origin.y}px)`, `circle(${r}px at ${origin.x}px ${origin.y}px)`] },
      { duration: 650, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)' },
    )
  })
}
