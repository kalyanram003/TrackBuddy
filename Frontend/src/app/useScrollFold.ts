import { useEffect, useState } from 'react'

/** drives --p (0..1) on the root for the header and sheet parallax, and reports when the header is folded */
export function useScrollFold(distance = 140): boolean {
  const [folded, setFolded] = useState(false)
  useEffect(() => {
    let ticking = false
    const root = document.documentElement
    const onScroll = () => {
      if (ticking) return
      ticking = true
      requestAnimationFrame(() => {
        root.style.setProperty('--p', Math.min(1, window.scrollY / distance).toFixed(3))
        setFolded(window.scrollY > 40)
        ticking = false
      })
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => { window.removeEventListener('scroll', onScroll); root.style.removeProperty('--p') }
  }, [distance])
  return folded
}
