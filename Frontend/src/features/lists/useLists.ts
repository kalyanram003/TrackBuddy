import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../lib/api'
import type { ListDto, ListRequest, TaskDto, TaskPatch, TaskRequest } from '../../lib/types'

function useRefresh() {
  const qc = useQueryClient()
  return () => Promise.all([
    qc.invalidateQueries({ queryKey: ['lists'] }),
    qc.invalidateQueries({ queryKey: ['today'] }),
    qc.invalidateQueries({ queryKey: ['tasks'] }),
  ])
}

export function useLists() {
  const refresh = useRefresh()
  const query = useQuery({ queryKey: ['lists'], queryFn: () => api<ListDto[]>('/api/lists') })
  const create = useMutation({ mutationFn: (req: ListRequest) => api<ListDto>('/api/lists', { method: 'POST', body: JSON.stringify(req) }), onSettled: refresh })
  const update = useMutation({
    mutationFn: ({ id, req }: { id: number; req: ListRequest }) => api<ListDto>(`/api/lists/${id}`, { method: 'PATCH', body: JSON.stringify(req) }),
    onSettled: refresh,
  })
  const remove = useMutation({ mutationFn: (id: number) => api<void>(`/api/lists/${id}`, { method: 'DELETE' }), onSettled: refresh })
  return {
    ...query,
    create: (req: ListRequest) => create.mutateAsync(req),
    update: (id: number, req: ListRequest) => update.mutateAsync({ id, req }),
    remove: (id: number) => remove.mutateAsync(id),
  }
}

export function useListTasks(listId: number) {
  const refresh = useRefresh()
  const query = useQuery({ queryKey: ['tasks', listId], queryFn: () => api<TaskDto[]>(`/api/tasks?listId=${listId}&status=all`) })
  const run = useMutation({
    mutationFn: (call: () => Promise<unknown>) => call(),
    onSettled: refresh,
    onError: () => window.dispatchEvent(new CustomEvent('tb:error', { detail: "Couldn't save that. Check your connection and try again." })),
  })
  const json = (body: unknown) => JSON.stringify(body)
  return {
    ...query,
    create: (req: TaskRequest) => run.mutate(() => api('/api/tasks', { method: 'POST', body: json({ ...req, listId }) })),
    completeAsync: (id: number) => run.mutateAsync(() => api(`/api/tasks/${id}/complete`, { method: 'POST' })),
    uncomplete: (id: number) => run.mutate(() => api(`/api/tasks/${id}/uncomplete`, { method: 'POST' })),
    update: (id: number, patch: TaskPatch) => run.mutate(() => api(`/api/tasks/${id}`, { method: 'PATCH', body: json(patch) })),
    remove: (id: number) => run.mutate(() => api(`/api/tasks/${id}`, { method: 'DELETE' })),
  }
}
