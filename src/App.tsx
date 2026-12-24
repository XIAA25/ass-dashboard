import { Outlet, Route, Routes } from 'react-router'
import { AdminRoute, AuthGate } from './auth/AuthGate'
import { BoardPage } from './board/BoardPage'
import { AppShell } from './components/AppShell'
import { DinnerPage } from './dinner/DinnerPage'
import { AccountPage } from './pages/AccountPage'
import { AchievementsPage } from './pages/AchievementsPage'
import { AdminAchievementsPage } from './pages/AdminAchievementsPage'
import { AdminActivitiesPage } from './pages/AdminActivitiesPage'
import { AdminItemsPage } from './pages/AdminItemsPage'
import { AdminRaritiesPage } from './pages/AdminRaritiesPage'
import { AdminRarityItemsPage } from './pages/AdminRarityItemsPage'
import { AdminSettingsPage } from './pages/AdminSettingsPage'
import { AdminBrandingPage } from './pages/AdminBrandingPage'
import { AdminPlayersPage } from './pages/AdminPlayersPage'
import { CreateItemPage } from './pages/CreateItemPage'
import { GachaPage } from './pages/GachaPage'
import { ForgotPasswordPage } from './pages/ForgotPasswordPage'
import { JoinPage } from './pages/JoinPage'
import { LoginPage } from './pages/LoginPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { RegisterPage } from './pages/RegisterPage'
import { BrandingSync } from './theme/BrandingSync'

export function App() {
  return (
    <>
      <BrandingSync />
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        {/* Everything below can assume a logged-in user: the gate renders nothing else. */}
        <Route element={<LoggedIn />}>
          <Route path="/" element={<BoardPage />} />
          <Route path="/dinner" element={<DinnerPage />} />
          <Route path="/achievements" element={<AchievementsPage />} />
          <Route path="/account" element={<AccountPage />} />
          <Route path="/join" element={<JoinPage />} />
          <Route path="/gacha" element={<GachaPage />} />
          <Route path="/gacha/create/:rarityId" element={<CreateItemPage />} />
          <Route
            path="/admin/activities"
            element={
              <AdminRoute>
                <AdminActivitiesPage />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/achievements"
            element={
              <AdminRoute>
                <AdminAchievementsPage />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/items"
            element={
              <AdminRoute>
                <AdminItemsPage />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/items/rarities"
            element={
              <AdminRoute>
                <AdminRaritiesPage />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/items/:rarityId"
            element={
              <AdminRoute>
                <AdminRarityItemsPage />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/players"
            element={
              <AdminRoute>
                <AdminPlayersPage />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/settings/:tab?"
            element={
              <AdminRoute>
                <AdminSettingsPage />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/branding"
            element={
              <AdminRoute>
                <AdminBrandingPage />
              </AdminRoute>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </>
  )
}

function LoggedIn() {
  return (
    <AuthGate>
      <AppShell>
        <Outlet />
      </AppShell>
    </AuthGate>
  )
}
