import type { ListDto } from '../../lib/types'

/** list colours are stored as hex, the paper palette swaps them for theme aware tokens */
const tokens: Record<string, string> = {
  '#8b93ff': 'var(--lilac)', '#8a72c4': 'var(--lilac)', '#6e9a6a': 'var(--sage)', '#4f86bf': 'var(--sky)', '#d9823b': 'var(--apricot)',
}
export const palette = [
  { hex: '#8A72C4', name: 'Lilac' },
  { hex: '#4F86BF', name: 'Sky' },
  { hex: '#6E9A6A', name: 'Sage' },
  { hex: '#D9823B', name: 'Apricot' },
]

export function colorOf(hex?: string | null): string {
  if (!hex) return 'var(--lilac)'
  return tokens[hex.toLowerCase()] ?? hex
}

export function listById(lists: ListDto[] | undefined, id: number) {
  return lists?.find((l) => l.id === id)
}
