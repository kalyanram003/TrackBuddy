import { useDock } from '../../app/DockContext'

const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/**
 * the signature move: ink fills (css), a pen line strikes the title,
 * then the row peels off and flies into the Done pile while the list closes the gap
 */
export function useCompleteMotion() {
  const { pileRef } = useDock()

  /** puts a row back the way it was, used when the server says no */
  function reset(row: HTMLElement) {
    row.classList.remove('done')
    row.style.visibility = ''
    row.getAnimations?.().forEach((a) => a.cancel())
    row.querySelectorAll('.strike').forEach((el) => el.remove())
  }

  async function play(row: HTMLElement, title: HTMLElement): Promise<void> {
    row.classList.add('done')
    if (reduced() || !row.animate) return
    const w = title.getBoundingClientRect().width + 8
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('class', 'strike')
    svg.setAttribute('viewBox', `0 0 ${w} 18`)
    svg.setAttribute('aria-hidden', 'true')
    svg.style.width = `${w}px`
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    path.setAttribute('d', `M2 11 C ${w * 0.25} 6, ${w * 0.5} 14, ${w * 0.75} 8 S ${w - 6} 10, ${w - 2} 7`)
    svg.appendChild(path)
    title.parentElement?.appendChild(svg)
    const len = path.getTotalLength?.() ?? w
    path.style.strokeDasharray = `${len}`
    await path.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }],
      { duration: 380, delay: 220, easing: 'cubic-bezier(.6,0,.3,1)', fill: 'forwards' }).finished
    await new Promise((r) => setTimeout(r, 140))

    const pile = pileRef.current
    const a = row.getBoundingClientRect()
    const b = pile?.getBoundingClientRect() ?? a
    const ghost = row.cloneNode(true) as HTMLElement
    Object.assign(ghost.style, {
      position: 'fixed', left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, margin: '0', zIndex: '50',
      background: 'var(--sheet)', borderRadius: '16px', boxShadow: 'var(--lift)', borderBottom: '0', pointerEvents: 'none',
    })
    document.body.appendChild(ghost)
    row.style.visibility = 'hidden'
    const dx = b.left + 12 - a.left
    const dy = b.top - a.top
    const fly = ghost.animate([
      { transform: 'translate(0,0) rotate(0) scale(1)', opacity: 1 },
      { transform: 'translate(0,-14px) rotate(-3deg) scale(1.03)', opacity: 1, offset: 0.22 },
      { transform: `translate(${dx}px,${dy}px) rotate(8deg) scale(.12)`, opacity: 0.4 },
    ], { duration: 720, easing: 'cubic-bezier(.5,0,.2,1)' })
    const h = row.offsetHeight
    row.animate([{ height: `${h}px`, paddingTop: '10px', paddingBottom: '10px' }, { height: '0px', paddingTop: '0px', paddingBottom: '0px', borderBottomWidth: '0px' }],
      { duration: 420, delay: 260, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' })
    await fly.finished
    ghost.remove()
  }

  return { play, reset }
}
