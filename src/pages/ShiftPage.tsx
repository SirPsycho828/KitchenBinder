import { useState, useEffect, useCallback } from "react"
import { useAuth } from "@/hooks/useAuth"
import { getLocation } from "@/services/locations"
import { getShift } from "@/services/shifts"
import { NamePromptCard } from "@/components/NamePromptCard"
import { OpenShiftFlow } from "@/pages/shift/OpenShiftFlow"
import { ActiveShiftView } from "@/pages/shift/ActiveShiftView"
import type { Location, Shift } from "@/types"

export function ShiftPage() {
  const { user } = useAuth()
  const [location, setLocation] = useState<Location | null>(null)
  const [activeShift, setActiveShift] = useState<Shift | null>(null)
  const [loading, setLoading] = useState(true)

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

  const showNamePrompt = user?.role === "owner" && location && !location.name

  return (
    <div className="flex-1 flex flex-col">
      {showNamePrompt && <NamePromptCard />}
      {!activeShift && user && location && (
        <OpenShiftFlow
          locationId={location.id}
          userId={user.id}
          userRole={user.role}
          onShiftOpened={loadData}
        />
      )}
      {activeShift && (
        <ActiveShiftView
          locationId={location!.id}
          shiftId={activeShift.id}
          shift={activeShift}
          userId={user!.id}
          onCloseShift={loadData}
        />
      )}
    </div>
  )
}
