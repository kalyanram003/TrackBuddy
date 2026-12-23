import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { getTheme, initTheme, setTheme } from './theme'

describe('theme', () => {
  beforeEach(() => {
    localStorage.clear()
    delete document.documentElement.dataset.theme
  })
  afterEach(() => {
    delete (document as unknown as { startViewTransition?: unknown }).startViewTransition
  })

  it('initThemeAppliesStoredChoice', () => {
    localStorage.setItem('tb.theme', 'dark')
    initTheme()
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(getTheme()).toBe('dark')
  })

  it('setThemePersistsAndApplies', () => {
    setTheme('light')
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(localStorage.getItem('tb.theme')).toBe('light')
  })

  it('worksWithoutViewTransitions', () => {
    setTheme('dark', { x: 10, y: 10 })
    expect(getTheme()).toBe('dark')
  })
})
