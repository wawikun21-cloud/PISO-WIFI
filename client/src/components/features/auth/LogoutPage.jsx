import { useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { useAppStore } from "@/store/appStore.js"
import { apiRequest } from "@/lib/api.js"

export function LogoutPage() {
  const navigate = useNavigate()
  const setUser = useAppStore((state) => state.setUser)

  useEffect(() => {
    const logout = async () => {
      try {
        await apiRequest("/api/auth/logout", {
          method: "POST",
        })
      } finally {
        setUser(null)
        navigate("/login", { replace: true })
      }
    }
    logout()
  }, [navigate, setUser])

  return null
}
