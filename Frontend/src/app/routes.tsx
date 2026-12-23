import { Route, Routes } from 'react-router-dom'
import { LoginPage } from '../features/auth/LoginPage'
import { RequireAuth } from '../features/auth/RequireAuth'
import { SettingsPage } from '../features/settings/SettingsPage'
import { TodayPage } from '../features/today/TodayPage'
import { QuickAdd } from '../features/today/QuickAdd'
import { AppShell } from './AppShell'

function Placeholder({ title }: { title: string }) {
  return <h1 className="page-title" style={{ paddingTop: 24 }}>{title}</h1>
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<RequireAuth />}>
        <Route element={<AppShell quickAdd={<QuickAdd />} />}>
          <Route path="/" element={<TodayPage />} />
          <Route path="/lists" element={<Placeholder title="Lists" />} />
          <Route path="/lists/:id" element={<Placeholder title="List" />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>
      </Route>
    </Routes>
  )
}
