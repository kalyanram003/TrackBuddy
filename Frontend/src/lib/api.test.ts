import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api, ApiError } from './api'
import { auth } from './auth'

function mockFetch(status: number, body: unknown) {
  const fn = vi.fn().mockResolvedValue(
    new Response(body === undefined ? null : JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
  )
  vi.stubGlobal('fetch', fn)
  return fn
}

describe('api', () => {
  beforeEach(() => {
    localStorage.clear()
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('addsBearerToken', async () => {
    auth.set('abc123')
    const fetchFn = mockFetch(200, { ok: true })

    const res = await api<{ ok: boolean }>('/api/me')

    expect(res).toEqual({ ok: true })
    const [url, init] = fetchFn.mock.calls[0]
    expect(url).toMatch(/\/api\/me$/)
    expect(new Headers(init.headers).get('Authorization')).toBe('Bearer abc123')
  })

  it('throwsApiErrorWithDetail', async () => {
    auth.set('abc123')
    mockFetch(400, { title: 'Bad Request', detail: 'title must be 1 to 500 characters' })

    const err = (await api('/api/tasks', { method: 'POST', body: '{}' }).catch((e: unknown) => e)) as ApiError

    expect(err).toBeInstanceOf(ApiError)
    expect(err.status).toBe(400)
    expect(err.detail).toBe('title must be 1 to 500 characters')
  })

  it('clearsTokenAndRedirectsOn401', async () => {
    auth.set('expired')
    mockFetch(401, undefined)
    const assign = vi.fn()
    vi.stubGlobal('location', { ...window.location, assign, pathname: '/' })

    await api('/api/today').catch(() => undefined)

    expect(auth.get()).toBeNull()
    expect(assign).toHaveBeenCalledWith('/login')
  })

  it('returnsUndefinedFor204', async () => {
    auth.set('abc123')
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 204 })))

    await expect(api('/api/tasks/1', { method: 'DELETE' })).resolves.toBeUndefined()
  })

  it('loginWrongPasswordKeepsServerMessage', async () => {
    auth.set('old')
    mockFetch(401, { detail: 'Wrong email or password' })
    const assign = vi.fn()
    vi.stubGlobal('location', { ...window.location, pathname: '/login', assign })

    const err = (await api('/api/auth/login', { method: 'POST', body: '{}' }).catch((e) => e)) as ApiError

    expect(err.detail).toBe('Wrong email or password')
    expect(assign).not.toHaveBeenCalled()
  })
})
