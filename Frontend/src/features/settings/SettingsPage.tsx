import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { PageHeader } from '../../app/PageHeader'
import { api } from '../../lib/api'
import { auth } from '../../lib/auth'
import type { UserDto } from '../../lib/types'
import './settings.css'

const zones: string[] = (Intl as unknown as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf?.('timeZone') ?? ['Asia/Kolkata', 'UTC']

export function SettingsPage() {
  const qc = useQueryClient()
  const nav = useNavigate()
  const me = useQuery({ queryKey: ['me'], queryFn: () => api<UserDto>('/api/me') })
  const save = useMutation({
    mutationFn: (timezone: string) => api<UserDto>('/api/me', { method: 'PATCH', body: JSON.stringify({ timezone }) }),
    onSuccess: (u) => { qc.setQueryData(['me'], u); qc.invalidateQueries({ queryKey: ['today'] }) },
  })
  return (
    <>
      <PageHeader><h1 className="page-title">Settings</h1></PageHeader>
      <div className="sheet settings">
        <label>
          Timezone
          <select value={me.data?.timezone ?? ''} onChange={(e) => save.mutate(e.target.value)} disabled={!me.data}>
            {zones.map((z) => <option key={z} value={z}>{z.replace(/_/g, ' ')}</option>)}
          </select>
          <small>"Today" and reminders follow this timezone.</small>
        </label>
        <p className="who">Logged in as {me.data?.email ?? '…'}</p>
        <button className="quiet" onClick={() => { auth.clear(); qc.clear(); nav('/login', { replace: true }) }}>Log out</button>
      </div>
    </>
  )
}
