import { createContext, useContext } from 'react'

export interface Dock {
  /** the Done pile, rows fly into it when completed */
  pileRef: React.RefObject<HTMLButtonElement | null>
  /** what tapping the pile does on the current page, it shows today's done count everywhere */
  setPile: (onOpen?: () => void) => void
  pulsePile: () => void
  toast: (text: string, undo?: () => void) => void
}

export const DockContext = createContext<Dock | null>(null)

export function useDock(): Dock {
  const d = useContext(DockContext)
  if (!d) throw new Error('useDock must be used inside AppShell')
  return d
}
