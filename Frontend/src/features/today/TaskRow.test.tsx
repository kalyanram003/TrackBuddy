import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { DockContext, type Dock } from '../../app/DockContext'
import type { TaskDto } from '../../lib/types'
import { TaskRow } from './TaskRow'

const task: TaskDto = {
  id: 1, title: 'buy milk', notes: null, listId: 1, dueDate: '2026-12-23', startAt: null, durationMin: null,
  priority: 'NORMAL', completedAt: null, source: 'TEXT', createdAt: '2026-12-23T00:00:00Z',
}
const dock: Dock = { pileRef: { current: null }, setPile: () => {}, pulsePile: () => {}, toast: () => {} }

function row(onComplete: (t: TaskDto) => Promise<unknown>) {
  render(<DockContext.Provider value={dock}><TaskRow task={task} onComplete={onComplete} onOpen={() => {}} /></DockContext.Provider>)
  return screen.getByRole('button', { name: 'Mark buy milk done' })
}

describe('TaskRow', () => {
  it('completeIsSentRightAway', () => {
    const onComplete = vi.fn().mockResolvedValue(undefined)
    fireEvent.click(row(onComplete))
    expect(onComplete).toHaveBeenCalledWith(task)
  })

  it('rowResetsWhenCompleteFails', async () => {
    const onComplete = vi.fn().mockRejectedValue(new Error('offline'))
    const tick = row(onComplete)
    fireEvent.click(tick)
    await waitFor(() => expect(tick.closest('.t')).not.toHaveClass('done'))
    fireEvent.click(tick)
    expect(onComplete).toHaveBeenCalledTimes(2)
  })
})
