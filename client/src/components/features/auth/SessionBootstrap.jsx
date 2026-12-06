import { useEffect, useRef } from "react"
import { apiRequest } from "@/lib/api.js"
import { useAppStore } from "@/store/appStore.js"

export function SessionBootstrap({ children }) {
  const hasStarted = useRef(false)
  const setUser = useAppStore((state) => state.setUser)
  const setSessionInitialized = useAppStore(
    (state) => state.setSessionInitialized
  )

  useEffect(() => {
    if (hasStarted.current) {
      return
    }
    hasStarted.current = true

    const restoreSession = async () => {
      try {
        const data = await apiRequest("/api/auth/me")
        setUser(data.admin)
      } catch {
        setUser(null)
      } finally {
        setSessionInitialized(true)
      }
    }

    restoreSession()
  }, [setSessionInitialized, setUser])

  return children
}
