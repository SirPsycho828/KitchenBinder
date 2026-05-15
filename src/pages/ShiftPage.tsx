import { useState, useEffect, useCallback } from "react"
import { Link } from "react-router"
import { useAuth } from "@/hooks/useAuth"
import { getLocation } from "@/services/locations"
import { getShift } from "@/services/shifts"
import { NamePromptCard } from "@/components/NamePromptCard"
import { OpenShiftFlow } from "@/pages/shift/OpenShiftFlow"
import { ActiveShiftView } from "@/pages/shift/ActiveShiftView"
import type { Location, Shift } from "@/types"

const KITCHEN_TYPE_LABELS: Record<string, string> = {
  food_truck: "Food Truck",
  ghost_kitchen: "Ghost Kitchen",
  commissary: "Commissary Kitchen",
  small_kitchen: "Small Kitchen",
}

function kitchenTypeLabel(type: string): string {
  return KITCHEN_TYPE_LABELS[type] ?? type
}

function getGreeting(timezone: string): string {
  const hour = new Date().toLocaleString("en-US", {
    hour: "numeric",
    hour12: false,
    timeZone: timezone,
  })
  const h = parseInt(hour)
  if (h >= 5 && h < 12) return "Good morning"
  if (h >= 12 && h < 17) return "Good afternoon"
  return "Good evening"
}

export function ShiftPage() {
  const { user } = useAuth()
  const [location, setLocation] = useState<Location | null>(null)
  const [activeShift, setActiveShift] = useState<Shift | null>(null)
  const [loading, setLoading] = useState(true)
  const [showOpenShiftFlow, setShowOpenShiftFlow] = useState(false)

  const loadData = useCallback(async () => {
    if (!user?.locationId) return
    setLoading(true)
    const loc = await getLocation(user.locationId)
    setLocation(loc)
    if (loc?.activeShiftId) {
      const shift = await getShift(user.locationId, loc.activeShiftId)
      setActiveShift(shift)
    } else {
      setActiveShift(null)
    }
    setLoading(false)
  }, [user?.locationId])

  useEffect(() => {
    loadData()
  }, [loadData])

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    )
  }

  // Active shift → show ActiveShiftView
  if (activeShift && location && user) {
    return (
      <ActiveShiftView
        locationId={location.id}
        shiftId={activeShift.id}
        shift={activeShift}
        userId={user.id}
        onCloseShift={loadData}
      />
    )
  }

  if (!user || !location) return null

  // No active shift → open shift flow
  if (showOpenShiftFlow) {
    return (
      <div className="flex-1 flex flex-col">
        <button
          type="button"
          onClick={() => setShowOpenShiftFlow(false)}
          className="flex items-center gap-1 text-sm text-neutral-500 hover:text-neutral-700 px-4 pt-4"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
          </svg>
          Back
        </button>
        <OpenShiftFlow
          locationId={location.id}
          userId={user.id}
          userRole={user.role}
          onShiftOpened={loadData}
        />
      </div>
    )
  }

  // Dashboard
  const showNamePrompt = user.role === "owner" && !location.name

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-lg mx-auto p-4 space-y-4">
        {/* Greeting header */}
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-xl font-semibold text-neutral-900">
              {getGreeting(location.timezone)}
              {user.displayName ? `, ${user.displayName}` : ""}
            </h1>
            <p className="text-sm text-neutral-500 mt-0.5">
              {location.name || kitchenTypeLabel(location.type)}
            </p>
          </div>
          {user.role === "owner" && (
            <Link
              to="/settings"
              className="p-2 -mr-2 text-neutral-400 hover:text-neutral-600 transition-colors"
              aria-label="Settings"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.325.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.241-.438.613-.43.992a7.723 7.723 0 010 .255c-.008.378.137.75.43.991l1.004.827c.424.35.534.955.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.47 6.47 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.281c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.019-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.991a6.932 6.932 0 010-.255c.007-.38-.138-.751-.43-.992l-1.004-.827a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.086.22-.128.332-.183.582-.495.644-.869l.214-1.28z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </Link>
          )}
        </div>

        {/* Name prompt (owner only, if location name is empty) */}
        {showNamePrompt && <NamePromptCard />}

        {/* Start Shift card */}
        <button
          type="button"
          onClick={() => setShowOpenShiftFlow(true)}
          className="w-full text-left rounded-xl border-l-4 border-l-teal-600 border border-neutral-200 bg-teal-50 p-4 hover:bg-teal-100/60 transition-colors"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-teal-900">Start a Shift</p>
              <p className="text-xs text-teal-700 mt-0.5">Open your shift checklist</p>
            </div>
            <svg className="h-5 w-5 text-teal-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
            </svg>
          </div>
        </button>
      </div>
    </div>
  )
}
