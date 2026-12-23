// date-only strings are days in the users timezone, never parse them as UTC

export function localDate(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number)
  return localDate(new Date(y, m - 1, d + n))
}

export function parseDay(day: string): Date {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function hhmm(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })
}

export function duration(min: number | null): string {
  if (!min) return ''
  if (min < 60) return `${min} min`
  const h = min / 60
  return Number.isInteger(h) ? `${h} hour${h > 1 ? 's' : ''}` : `${Math.floor(h)} h ${min % 60} min`
}
