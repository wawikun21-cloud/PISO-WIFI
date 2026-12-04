import { useEffect, useRef } from "react"

function ExternalSync({ url }) {
  const intervalId = useRef(null)
  const lastUpdateRef = useRef(new Date())

  useEffect(() => {
    if (intervalId.current) {
      clearInterval(intervalId.current)
      intervalId.current = null
    }
    intervalId.current = setInterval(() => {
      fetch(url)
        .then((res) => {
          if (res.ok) {
            lastUpdateRef.current = res.status
              ? new Date(res.status)
              : new Date()
          }
        })
        .catch(() => {})
    }, 1000)
    return () => {
      if (intervalId.current) {
        clearInterval(intervalId.current)
        intervalId.current = null
      }
    }
  }, [url])

  return { lastUpdate: lastUpdateRef.current }
}

export function useExternalSync(url) {
  return ExternalSync({ url })
}
