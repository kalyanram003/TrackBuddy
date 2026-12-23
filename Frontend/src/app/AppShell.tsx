import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useLocation, useNavigate, useOutlet } from 'react-router-dom'
import { useToday } from '../features/today/useToday'
import { DockContext, type Dock } from './DockContext'
import { MicIcon } from './Icons'
import './shell.css'

interface ToastState { id: number; text: string; undo?: () => void }

export function AppShell({ quickAdd }: { quickAdd?: ReactNode }) {
  const outlet = useOutlet()
  const location = useLocation()
  const pileRef = useRef<HTMLButtonElement>(null)
  const countRef = useRef<HTMLSpanElement>(null)
  const navigate = useNavigate()
  const done = useToday().data?.doneToday ?? 0
  const openPile = useRef<(() => void) | undefined>(undefined)
  const [toast, setToast] = useState<ToastState | null>(null)
  const timer = useRef<number | undefined>(undefined)

  const setPile = useCallback((onOpen?: () => void) => {
    openPile.current = onOpen
  }, [])

  const pulsePile = useCallback(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduce) return
    countRef.current?.animate?.([{ transform: 'translateY(8px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.3,1.4,.5,1)' })
    pileRef.current?.animate?.([{ transform: 'scale(1)' }, { transform: 'scale(1.12) rotate(-3deg)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' })
  }, [])

  const showToast = useCallback((text: string, undo?: () => void) => {
    window.clearTimeout(timer.current)
    setToast({ id: Date.now(), text, undo })
    timer.current = window.setTimeout(() => setToast(null), 3600)
  }, [])

  useEffect(() => {
    const onError = (e: Event) => showToast((e as CustomEvent<string>).detail)
    window.addEventListener('tb:error', onError)
    return () => window.removeEventListener('tb:error', onError)
  }, [showToast])

  const dock = useMemo<Dock>(() => ({ pileRef, setPile, pulsePile, toast: showToast }), [setPile, pulsePile, showToast])

  return (
    <DockContext.Provider value={dock}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={location.pathname.split('/')[1] || 'today'} className="app"
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.22, ease: [0.2, 0.9, 0.2, 1] }}>
          {outlet}
        </motion.div>
      </AnimatePresence>

      <div className="dock">
        <button ref={pileRef} className="pile" aria-label={`Done today: ${done}`} onClick={() => (openPile.current ? openPile.current() : navigate('/'))}>
          <span className="cards" aria-hidden><i /><i /><i /></span>
          <span className="pile-label">Done</span> <span className="count" ref={countRef} key={done}>{done}</span>
        </button>
        {quickAdd ?? <input className="dock-input" placeholder="Add a task or a thought" aria-label="Add a task or a thought" />}
        <button className="mic" aria-label="Talk (coming in the next update)" onClick={() => showToast('Voice capture arrives in the next update')}>
          <MicIcon />
        </button>
      </div>

      <AnimatePresence>
        {toast && (
          <motion.div key={toast.id} className="toast" role="status" initial={{ opacity: 0, y: 20, x: '-50%' }} animate={{ opacity: 1, y: 0, x: '-50%' }} exit={{ opacity: 0, y: 20, x: '-50%' }}>
            <span>{toast.text}</span>
            {toast.undo && <button onClick={() => { toast.undo?.(); setToast(null) }}>Undo</button>}
          </motion.div>
        )}
      </AnimatePresence>
    </DockContext.Provider>
  )
}
