import { useState, useEffect } from "react"
import { useAuth } from "@/hooks/useAuth"
import { getLocation } from "@/services/locations"
import { NamePromptCard } from "@/components/NamePromptCard"
import type { Location } from "@/types"

export function ShiftPage() {
  const { user } = useAuth()
  const [location, setLocation] = useState<Location | null>(null)

  useEffect(() => {
    if (!user?.locationId) return
    getLocation(user.locationId).then(setLocation)
  }, [user?.locationId])

  const showNamePrompt = user?.role === "owner" && location && !location.name

  return (
    <div className="flex-1 flex flex-col">
      {showNamePrompt && <NamePromptCard />}
      <div className="flex-1 flex items-center justify-center">
        <p className="text-sm text-neutral-500">
          {location?.name || "Your Kitchen"} — Shift view coming soon
        </p>
      </div>
    </div>
  )
}
