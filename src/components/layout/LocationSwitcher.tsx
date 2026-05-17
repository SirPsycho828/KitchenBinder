import { useState, useRef, useEffect } from "react"
import { useLocation } from "@/hooks/useLocation"
import { useAuth } from "@/hooks/useAuth"

const KITCHEN_TYPE_LABELS: Record<string, string> = {
  food_truck: "Truck",
  ghost_kitchen: "Ghost",
  commissary: "Commissary",
  small_kitchen: "Kitchen",
}

export function LocationSwitcher() {
  const { user } = useAuth()
  const { activeLocation, locations, switchLocation } = useLocation()
  const [open, setOpen] = useState(false)
  const [pendingSwitchId, setPendingSwitchId] = useState<string | null>(null)
  const ref = useRef<HTMLDivElement>(null)

  // Hide if single location or staff
  if (!activeLocation || locations.length <= 1 || user?.role !== "owner") {
    return null
  }

  // Close on outside click
  useEffect(() => {
    if (!open) return
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener("mousedown", handler)
    return () => document.removeEventListener("mousedown", handler)
  }, [open])

  const handleLocationClick = async (locId: string) => {
    if (locId === activeLocation.id) {
      setOpen(false)
      return
    }
    // Check for active shift or pending uploads
    const { getQueueSize } = await import("@/lib/photoQueue")
    const queueSize = await getQueueSize()
    if (activeLocation.activeShiftId || queueSize > 0) {
      setPendingSwitchId(locId)
      setOpen(false)
      return
    }
    await switchLocation(locId)
    setOpen(false)
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1 text-sm font-semibold text-foreground truncate max-w-[200px]"
      >
        <span className="truncate">{activeLocation.name || "Unnamed"}</span>
        <svg
          className={`h-4 w-4 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
        </svg>
      </button>

      {open && (
        <div className="absolute top-full left-0 mt-1 w-64 rounded-[6px] border border-border bg-card shadow-lg z-50 overflow-hidden">
          {locations.map((loc) => (
            <button
              key={loc.id}
              type="button"
              onClick={() => handleLocationClick(loc.id)}
              className={`w-full text-left px-4 py-3 flex items-center justify-between hover:bg-background transition-colors ${
                loc.id === activeLocation.id ? "bg-primary/5" : ""
              }`}
            >
              <div className="flex flex-col gap-0.5">
                <span className="text-sm font-medium text-foreground">
                  {loc.name || "Unnamed"}
                </span>
                <span className="text-xs px-1.5 py-0.5 rounded-full bg-muted text-muted-foreground">
                  {KITCHEN_TYPE_LABELS[loc.type] ?? loc.type}
                </span>
              </div>
              {loc.id === activeLocation.id && (
                <svg className="h-4 w-4 text-primary shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              )}
            </button>
          ))}
        </div>
      )}

      {/* Switch confirmation dialog */}
      {pendingSwitchId && (() => {
        const target = locations.find(l => l.id === pendingSwitchId)
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="bg-card rounded-[6px] p-6 max-w-sm w-full space-y-4">
              <h2 className="text-base font-semibold text-foreground">Switch location?</h2>
              <p className="text-sm text-muted-foreground">
                {activeLocation.activeShiftId
                  ? <>You have an active shift at <strong>{activeLocation.name || "current location"}</strong>. The shift will stay open.</>
                  : <>You have pending photo uploads at <strong>{activeLocation.name || "current location"}</strong>.</>
                }
                {" "}Switch to <strong>{target?.name || "new location"}</strong>?
              </p>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setPendingSwitchId(null)}
                  className="flex-1 px-4 py-2 text-sm font-medium rounded-lg border border-neutral-300 text-foreground hover:bg-background"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await switchLocation(pendingSwitchId)
                    setPendingSwitchId(null)
                  }}
                  className="flex-1 px-4 py-2 text-sm font-medium rounded-lg bg-primary text-white hover:bg-teal-700"
                >
                  Switch Anyway
                </button>
              </div>
            </div>
          </div>
        )
      })()}
    </div>
  )
}
