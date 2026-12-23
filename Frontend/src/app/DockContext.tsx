import { createContext, useContext } from 'react'

export interface Dock {
  /** the Done pile, rows fly into it when completed */
  pileRef: React.RefObject<HTMLButtonElement | null>
  /** count shown on the pile and what tapping it does */
  setPile: (count: number, onOpen?: () => void) => void
  pulsePile: () => void
  toast: (text: string, undo?: () => void) => void
}

export const DockContext = createContext<Dock | null>(null)

export function useDock(): Dock {
  const d = useContext(DockContext)
  if (!d) throw new Error('useDock must be used inside AppShell')
  return d
}
