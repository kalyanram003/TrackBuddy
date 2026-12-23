import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, renderHook, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ListDto } from '../../lib/types'

vi.mock('../../lib/api', () => ({ api: vi.fn() }))
import { api } from '../../lib/api'
import { DockContext, type Dock } from '../../app/DockContext'
import { ListsPage } from './ListsPage'
import { useLists } from './useLists'

const mockApi = vi.mocked(api)
const lists: ListDto[] = [
  { id: 1, name: 'Inbox', color: '#8B93FF', icon: null, position: 0, inbox: true, openCount: 2 },
  { id: 2, name: 'Work', color: '#4F86BF', icon: null, position: 1, inbox: false, openCount: 1 },
]
const dock: Dock = { pileRef: { current: null }, setPile: () => {}, pulsePile: () => {}, toast: () => {} }

function wrap(qc: QueryClient) {
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={qc}>
      <DockContext.Provider value={dock}><MemoryRouter>{children}</MemoryRouter></DockContext.Provider>
    </QueryClientProvider>
  )
}

describe('lists', () => {
  beforeEach(() => {
    mockApi.mockReset()
    mockApi.mockImplementation((path: string) => Promise.resolve(path === '/api/lists' ? lists : undefined))
  })

  it('deletingListInvalidatesListsAndToday', async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const spy = vi.spyOn(qc, 'invalidateQueries')
    const { result } = renderHook(() => useLists(), { wrapper: wrap(qc) })
    await waitFor(() => expect(result.current.data).toHaveLength(2))

    await act(async () => { await result.current.remove(2) })

    expect(mockApi).toHaveBeenCalledWith('/api/lists/2', { method: 'DELETE' })
    const keys = spy.mock.calls.map((c) => JSON.stringify(c[0]?.queryKey))
    expect(keys).toContain(JSON.stringify(['lists']))
    expect(keys).toContain(JSON.stringify(['today']))
  })

  it('inboxHasNoDeleteAction', async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(<ListsPage />, { wrapper: wrap(qc) })
    await screen.findByText('Work')
    expect(screen.queryByRole('button', { name: 'Delete Inbox' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Delete Work' })).toBeInTheDocument()
  })
})
