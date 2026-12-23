import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

vi.mock('../../lib/api', () => ({ api: vi.fn(), ApiError: class extends Error {} }))
import { api } from '../../lib/api'
import { LoginPage } from './LoginPage'

describe('LoginPage', () => {
  it('loginDoesNotOverwriteSavedTimezone', async () => {
    vi.mocked(api).mockResolvedValue({ token: 't', user: { id: 1, email: 'a@b.c', name: null, timezone: 'Pacific/Fiji' } })
    render(<MemoryRouter><LoginPage /></MemoryRouter>)
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'a@b.c' } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'password123' } })
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }))

    await waitFor(() => expect(api).toHaveBeenCalledWith('/api/auth/login', expect.anything()))
    expect(api).not.toHaveBeenCalledWith('/api/me', expect.anything())
  })
})
