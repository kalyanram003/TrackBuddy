import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { TaskDto, TodayDto } from '../../lib/types'

vi.mock('../../lib/api', () => ({ api: vi.fn() }))
import { api } from '../../lib/api'
import { useToday } from './useToday'

const mockApi = vi.mocked(api)

const task = (id: number, title: string, extra: Partial<TaskDto> = {}): TaskDto => ({
  id, title, notes: null, listId: 1, dueDate: '2026-12-23', startAt: null, durationMin: null,
  priority: 'NORMAL', completedAt: null, source: 'TEXT', createdAt: '2026-12-23T00:00:00Z', ...extra,
})

const today = (): TodayDto => ({
  date: '2026-12-23', overdue: [], timed: [], untimed: [task(1, 'buy milk')], doneToday: 0, totalToday: 1,
})

function setup() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  return renderHook(() => useToday(), { wrapper })
}

describe('useToday', () => {
  beforeEach(() => { mockApi.mockReset() })

  it('completeIsOptimisticAndRollsBackOnError', async () => {
    let rejectComplete: (e: Error) => void = () => {}
    mockApi.mockImplementation((path: string) => {
      if (path === '/api/today') return Promise.resolve(today())
      return new Promise((_, reject) => { rejectComplete = reject })
    })
    const { result } = setup()
    await waitFor(() => expect(result.current.data?.untimed).toHaveLength(1))

    act(() => { result.current.complete(1) })
    await waitFor(() => expect(result.current.data?.untimed[0].completedAt).not.toBeNull())
    expect(result.current.data?.doneToday).toBe(1)

    await act(async () => { rejectComplete(new Error('offline')) })
    await waitFor(() => expect(result.current.data?.untimed[0].completedAt).toBeNull())
    expect(result.current.data?.doneToday).toBe(0)
  })

  it('createAppearsImmediately', async () => {
    mockApi.mockImplementation((path: string) => {
      if (path === '/api/today') return Promise.resolve(today())
      return new Promise(() => {}) // server never answers, the row should still show
    })
    const { result } = setup()
    await waitFor(() => expect(result.current.data).toBeDefined())

    act(() => { result.current.create({ title: 'call the bank' }) })

    await waitFor(() => expect(result.current.data?.untimed.map((t) => t.title)).toContain('call the bank'))
    expect(result.current.data?.totalToday).toBe(2)
  })

  it('failedCreateReportsErrorAndCallsBack', async () => {
    mockApi.mockImplementation((path: string) =>
      path === '/api/today' ? Promise.resolve(today()) : Promise.reject(new Error('offline')))
    const heard = vi.fn()
    window.addEventListener('tb:error', heard)
    const onError = vi.fn()
    const { result } = setup()
    await waitFor(() => expect(result.current.data).toBeDefined())

    act(() => { result.current.create({ title: 'lost?' }, { onError }) })

    await waitFor(() => expect(onError).toHaveBeenCalled())
    expect(heard).toHaveBeenCalled()
    window.removeEventListener('tb:error', heard)
  })
})
