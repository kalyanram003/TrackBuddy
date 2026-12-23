import { useEffect, useRef } from 'react'
import { localDate } from '../lib/dates'

/** calls back once when the local day changes, checked every 30s */
export function useDayRollover(onChange: () => void) {
  const cb = useRef(onChange)
  cb.current = onChange
  useEffect(() => {
    let day = localDate()
    const id = setInterval(() => {
      const now = localDate()
      if (now !== day) { day = now; cb.current() }
    }, 30_000)
    return () => clearInterval(id)
  }, [])
}
