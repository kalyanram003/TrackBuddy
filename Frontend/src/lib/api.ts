import { auth } from './auth'

export const API_URL: string = import.meta.env.VITE_API_URL ?? 'http://localhost:8080'

export class ApiError extends Error {
  readonly status: number
  readonly detail: string

  constructor(status: number, detail: string) {
    super(detail)
    this.status = status
    this.detail = detail
  }
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  const token = auth.get()
  if (token) headers.set('Authorization', `Bearer ${token}`)
  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json')

  const res = await fetch(`${API_URL}${path}`, { ...init, headers })

  if (res.status === 401 && !path.startsWith('/api/auth/')) {
    auth.clear()
    if (window.location.pathname !== '/login') window.location.assign('/login')
    throw new ApiError(401, 'Please log in again')
  }
  if (!res.ok) {
    let detail = res.statusText || 'Something went wrong'
    try {
      const body = await res.json()
      detail = body.detail ?? body.title ?? detail
    } catch {
      /* not json */
    }
    throw new ApiError(res.status, detail)
  }
  if (res.status === 204) return undefined as T
  const text = await res.text()
  return (text ? JSON.parse(text) : undefined) as T
}
