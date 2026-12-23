import { Navigate, Outlet } from 'react-router-dom'
import { auth } from '../../lib/auth'

export function RequireAuth() {
  return auth.get() ? <Outlet /> : <Navigate to="/login" replace />
}
