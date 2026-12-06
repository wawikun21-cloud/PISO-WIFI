import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom"
import { CustomerPortalPage } from "@/components/features/customer/CustomerPortalPage.jsx"
import { AdminDashboardPage } from "@/components/features/admin/AdminDashboardPage.jsx"
import { LoginPage } from "@/components/features/auth/LoginPage.jsx"
import { LogoutPage } from "@/components/features/auth/LogoutPage.jsx"
import { NotFoundPage } from "@/components/features/shared/NotFoundPage.jsx"
import { ProtectedRoute } from "@/components/features/auth/ProtectedRoute.jsx"

export default function App() {
  return (
    <BrowserRouter>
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
        <Route path="/login" element={<LoginPage />} />
        <Route path="/logout" element={<LogoutPage />} />
        <Route path="/home" element={<Navigate to="/" replace />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  )
}
