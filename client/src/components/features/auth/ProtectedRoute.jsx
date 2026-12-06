import { Navigate, useLocation } from "react-router-dom"
import { LoadingScreen } from "@/components/features/loading/LoadingScreen.jsx"
import { useAppStore } from "@/store/appStore.js"

export function ProtectedRoute({ admin = false, children }) {
  const user = useAppStore((state) => state.user)
  const sessionInitialized = useAppStore((state) => state.sessionInitialized)
  const location = useLocation()

  if (!sessionInitialized) {
    return <LoadingScreen label="Restoring your session..." />
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  if (admin && !user.username) {
    return <Navigate to="/" replace />
  }

  return children
}
