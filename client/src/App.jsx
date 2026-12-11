import { lazy, Suspense } from "react"
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom"
import { CustomerPortalPage } from "@/components/features/customer/CustomerPortalPage.jsx"
import { AppearanceProvider } from "@/components/features/appearance/AppearanceProvider.jsx"
import { LoadingScreen } from "@/components/features/loading/LoadingScreen.jsx"
import { NotFoundPage } from "@/components/features/shared/NotFoundPage.jsx"
import { ProtectedRoute } from "@/components/features/auth/ProtectedRoute.jsx"
import { NavigationProvider } from "@/components/features/shared/NavigationContext.jsx"

// Admin and auth pages are downloaded only when visited. While a page is
// downloading, <Suspense> shows the loading animation below.
const AdminDashboardPage = lazy(() =>
  import("@/components/features/admin/AdminDashboardPage.jsx").then(
    (module) => ({ default: module.AdminDashboardPage })
  )
)
const AdminAppearancePage = lazy(() =>
  import("@/components/features/appearance/AdminAppearancePage.jsx").then(
    (module) => ({ default: module.AdminAppearancePage })
  )
)
const LoginPage = lazy(() =>
  import("@/components/features/auth/LoginPage.jsx").then((module) => ({
    default: module.LoginPage,
  }))
)
const LogoutPage = lazy(() =>
  import("@/components/features/auth/LogoutPage.jsx").then((module) => ({
    default: module.LogoutPage,
  }))
)

export default function App() {
  return (
    <BrowserRouter>
      <NavigationProvider>
        <AppearanceProvider>
          <Suspense fallback={<LoadingScreen label="Loading page..." />}>
            <Routes>
              <Route path="/" element={<CustomerPortalPage />} />
              <Route path="/customer" element={<CustomerPortalPage />} />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute admin>
                    <AdminDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/appearance"
                element={
                  <ProtectedRoute admin>
                    <AdminAppearancePage />
                  </ProtectedRoute>
                }
              />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/logout" element={<LogoutPage />} />
              <Route path="/home" element={<Navigate to="/" replace />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </AppearanceProvider>
      </NavigationProvider>
    </BrowserRouter>
  )
}
