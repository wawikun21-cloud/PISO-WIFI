import { useCallback, useSyncExternalStore } from "react"

// Follows a CSS media query and re-renders when the answer changes.
export function useMediaQuery(query) {
  const subscribe = useCallback(
    (onChange) => {
      const mediaQuery = window.matchMedia(query)
      mediaQuery.addEventListener("change", onChange)
      return () => mediaQuery.removeEventListener("change", onChange)
    },
    [query]
  )
  const getSnapshot = useCallback(
    () => window.matchMedia(query).matches,
    [query]
  )
  return useSyncExternalStore(subscribe, getSnapshot, () => false)
}

export function usePrefersReducedMotion() {
  return useMediaQuery("(prefers-reduced-motion: reduce)")
}

function subscribeToConnection(onChange) {
  const connection = navigator.connection
  if (!connection?.addEventListener) {
    return () => {}
  }
  connection.addEventListener("change", onChange)
  return () => connection.removeEventListener("change", onChange)
}

// True when the visitor turned on their browser's data-saver mode.
export function useSaveData() {
  return useSyncExternalStore(
    subscribeToConnection,
    () => navigator.connection?.saveData === true,
    () => false
  )
}
