import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, ApiError } from '../../lib/api'
import { auth } from '../../lib/auth'
import type { AuthResponse } from '../../lib/types'
import './login.css'

export function LoginPage() {
  const nav = useNavigate()
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
    const body = {
      email: String(form.get('email')),
      password: String(form.get('password')),
      ...(mode === 'register' ? { name: String(form.get('name') || '') || null, timezone: zone } : {}),
    }
    setBusy(true)
    setError('')
    try {
      const res = await api<AuthResponse>(`/api/auth/${mode}`, { method: 'POST', body: JSON.stringify(body) })
      auth.set(res.token)
      // keep the server in step with the device so "today" is right
      if (res.user.timezone !== zone) {
        await api('/api/me', { method: 'PATCH', body: JSON.stringify({ timezone: zone }) }).catch(() => undefined)
      }
      nav('/', { replace: true })
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'Could not reach the server. Check your connection and try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="login">
      <div className="login-stack">
        <div className="ghost g2" />
        <div className="ghost g1" />
        <form className="sheet login-sheet" onSubmit={submit}>
          <h1>TrackBuddy</h1>
          <p className="lede">{mode === 'login' ? 'Your day, on one sheet.' : 'Set up your account. Only you can use it.'}</p>
          {mode === 'register' && (
            <label>
              Name
              <input name="name" autoComplete="name" />
            </label>
          )}
          <label>
            Email
            <input name="email" type="email" required autoComplete="email" />
          </label>
          <label>
            Password
            <input name="password" type="password" required minLength={8} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="primary" disabled={busy}>{mode === 'login' ? 'Log in' : 'Create account'}</button>
          <button type="button" className="switch" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError('') }}>
            {mode === 'login' ? 'First time here? Create your account' : 'Already have an account? Log in'}
          </button>
        </form>
      </div>
    </main>
  )
}
