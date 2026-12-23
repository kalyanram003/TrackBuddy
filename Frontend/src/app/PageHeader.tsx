import { useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { NavLink } from 'react-router-dom'
import { getTheme, setTheme } from './theme'
import { MenuIcon, MoonIcon, SunIcon } from './Icons'

const links = [
  { to: '/', label: 'Today' },
  { to: '/lists', label: 'Lists' },
  { to: '/settings', label: 'Settings' },
]

export function PageHeader({ children, extra, below, folded }: { children: ReactNode; extra?: ReactNode; below?: ReactNode; folded?: boolean }) {
  const [menu, setMenu] = useState(false)
  const [theme, setT] = useState(getTheme())
  return (
    <header className={`top${folded ? ' folded' : ''}`}>
      <div className="top-row">
        <div className="top-title">{children}</div>
        {extra}
        <nav className="navlinks" aria-label="Main">
          {links.map((l) => <NavLink key={l.to} to={l.to} end>{l.label}</NavLink>)}
        </nav>
        <div className="corner">
          <button className="round" aria-label={theme === 'dark' ? 'Switch to light paper' : 'Switch to dark paper'}
            onClick={(e) => { const next = theme === 'dark' ? 'light' : 'dark'; setTheme(next, { x: e.clientX, y: e.clientY }); setT(next) }}>
            {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
          </button>
          <button className="round menu-btn" aria-label="Open menu" onClick={() => setMenu(true)}><MenuIcon /></button>
        </div>
      </div>
      {below}
      <AnimatePresence>
        {menu && (
          <>
            <motion.div className="veil" key="veil" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMenu(false)} />
            <motion.nav key="sheet" className="upsheet navsheet" aria-label="Main" initial={{ y: '105%' }} animate={{ y: 0 }} exit={{ y: '105%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 320 }}>
              <div className="grab" />
              {links.map((l) => <NavLink key={l.to} to={l.to} end onClick={() => setMenu(false)}>{l.label}</NavLink>)}
            </motion.nav>
          </>
        )}
      </AnimatePresence>
    </header>
  )
}
