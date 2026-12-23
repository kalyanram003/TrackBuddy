import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../lib/api'
import type { TaskDto, TaskPatch, TaskRequest, TodayDto } from '../../lib/types'

const KEY = ['today']
type Ctx = { prev?: TodayDto }

function mapTasks(t: TodayDto, fn: (x: TaskDto) => TaskDto): TodayDto {
  return { ...t, overdue: t.overdue.map(fn), timed: t.timed.map(fn), untimed: t.untimed.map(fn) }
}
function isToday(t: TodayDto, id: number) {
  return [...t.timed, ...t.untimed].some((x) => x.id === id)
}

export function useToday() {
  const qc = useQueryClient()
  const query = useQuery({ queryKey: KEY, queryFn: () => api<TodayDto>('/api/today') })

  // every mutation: snapshot, change the cache at once, roll back if the server says no
  const optimistic = <V,>(change: (t: TodayDto, v: V) => TodayDto) => ({
    onMutate: async (v: V): Promise<Ctx> => {
      await qc.cancelQueries({ queryKey: KEY })
      const prev = qc.getQueryData<TodayDto>(KEY)
      if (prev) qc.setQueryData<TodayDto>(KEY, change(prev, v))
      return { prev }
    },
    onError: (_e: unknown, _v: V, ctx?: Ctx) => {
      if (ctx?.prev) qc.setQueryData(KEY, ctx.prev)
      window.dispatchEvent(new CustomEvent('tb:error', { detail: "Couldn't save that. Check your connection and try again." }))
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: KEY })
      qc.invalidateQueries({ queryKey: ['lists'] })
      qc.invalidateQueries({ queryKey: ['tasks'] })
    },
  })

  const setDone = (done: boolean) => (t: TodayDto, id: number) => {
    const now = new Date().toISOString()
    const counted = isToday(t, id)
    const next = mapTasks(t, (x) => (x.id === id ? { ...x, completedAt: done ? x.completedAt ?? now : null } : x))
    return counted ? { ...next, doneToday: Math.max(0, t.doneToday + (done ? 1 : -1)) } : next
  }

  const complete = useMutation({
    mutationFn: (id: number) => api<TaskDto>(`/api/tasks/${id}/complete`, { method: 'POST' }),
    ...optimistic(setDone(true)),
  })
  const uncomplete = useMutation({
    mutationFn: (id: number) => api<TaskDto>(`/api/tasks/${id}/uncomplete`, { method: 'POST' }),
    ...optimistic(setDone(false)),
  })
  const create = useMutation({
    mutationFn: (req: TaskRequest) => api<TaskDto>('/api/tasks', { method: 'POST', body: JSON.stringify(req) }),
    ...optimistic((t: TodayDto, req: TaskRequest) => {
      if (req.dueDate && req.dueDate !== t.date) return t
      const temp: TaskDto = {
        id: -Date.now(), title: req.title, notes: req.notes ?? null, listId: req.listId ?? 0, dueDate: t.date,
        startAt: req.startAt ?? null, durationMin: req.durationMin ?? null, priority: req.priority ?? 'NORMAL',
        completedAt: null, source: 'TEXT', createdAt: new Date().toISOString(),
      }
      return temp.startAt
        ? { ...t, timed: [...t.timed, temp].sort((a, b) => a.startAt!.localeCompare(b.startAt!)), totalToday: t.totalToday + 1 }
        : { ...t, untimed: [...t.untimed, temp], totalToday: t.totalToday + 1 }
    }),
  })
  const update = useMutation({
    mutationFn: ({ id, patch }: { id: number; patch: TaskPatch }) =>
      api<TaskDto>(`/api/tasks/${id}`, { method: 'PATCH', body: JSON.stringify(patch) }),
    ...optimistic((t: TodayDto, { id, patch }: { id: number; patch: TaskPatch }) => {
      const moved = patch.dueDate !== undefined && patch.dueDate !== t.date
      const drop = (xs: TaskDto[]) => xs.filter((x) => x.id !== id)
      if (moved) {
        const was = isToday(t, id)
        const wasDone = [...t.timed, ...t.untimed].find((x) => x.id === id)?.completedAt
        return { ...t, overdue: drop(t.overdue), timed: drop(t.timed), untimed: drop(t.untimed),
          totalToday: was ? t.totalToday - 1 : t.totalToday, doneToday: was && wasDone ? t.doneToday - 1 : t.doneToday }
      }
      return mapTasks(t, (x) => (x.id === id ? { ...x, ...patch } as TaskDto : x))
    }),
  })
  const remove = useMutation({
    mutationFn: (id: number) => api<void>(`/api/tasks/${id}`, { method: 'DELETE' }),
    ...optimistic((t: TodayDto, id: number) => {
      const drop = (xs: TaskDto[]) => xs.filter((x) => x.id !== id)
      return { ...t, overdue: drop(t.overdue), timed: drop(t.timed), untimed: drop(t.untimed), totalToday: isToday(t, id) ? t.totalToday - 1 : t.totalToday }
    }),
  })

  return {
    ...query,
    complete: (id: number) => complete.mutate(id),
    completeAsync: (id: number) => complete.mutateAsync(id),
    uncomplete: (id: number) => uncomplete.mutate(id),
    create: (req: TaskRequest, opts?: { onError?: () => void }) => create.mutate(req, { onError: opts?.onError }),
    update: (id: number, patch: TaskPatch) => update.mutate({ id, patch }),
    remove: (id: number) => remove.mutate(id),
  }
}
