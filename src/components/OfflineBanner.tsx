import { useState, useEffect } from "react"

export function OfflineBanner() {
  const [isOffline, setIsOffline] = useState(!navigator.onLine)
  const [collapsed, setCollapsed] = useState(false)

  useEffect(() => {
    const handleOnline = () => setIsOffline(false)
    const handleOffline = () => {
      setIsOffline(true)
      setCollapsed(false)
    }

    window.addEventListener("online", handleOnline)
    window.addEventListener("offline", handleOffline)
    return () => {
      window.removeEventListener("online", handleOnline)
      window.removeEventListener("offline", handleOffline)
    }
  }, [])

  // Auto-collapse after 5 seconds
  useEffect(() => {
    if (!isOffline) return
    const timer = setTimeout(() => setCollapsed(true), 5000)
    return () => clearTimeout(timer)
  }, [isOffline])

  if (!isOffline) return null

  if (collapsed) {
    return (
      <button
        onClick={() => setCollapsed(false)}
        className="w-full h-1 bg-neutral-400 shrink-0"
        aria-label="Expand offline banner"
      />
    )
  }

  return (
    <div
      className="bg-neutral-200 text-muted-foreground text-xs text-center py-2 px-4 shrink-0 cursor-pointer"
      onClick={() => setCollapsed(true)}
    >
      Offline - changes will sync when connection returns
    </div>
  )
}
