import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { auth } from '../../lib/auth'
import { RequireAuth } from './RequireAuth'

function app() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/login" element={<p>login page</p>} />
        <Route element={<RequireAuth />}>
          <Route path="/" element={<p>today page</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  )
}

describe('RequireAuth', () => {
  beforeEach(() => localStorage.clear())

  it('redirectsToLoginWithoutToken', () => {
    app()
    expect(screen.getByText('login page')).toBeInTheDocument()
  })

  it('rendersChildrenWithToken', () => {
    auth.set('token')
    app()
    expect(screen.getByText('today page')).toBeInTheDocument()
  })
})
