import {
  createContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from "react"
import { useAuth } from "@/hooks/useAuth"
import { getLocationsById } from "@/services/locations"
import { updateUser } from "@/services/users"
import type { Location } from "@/types"

interface LocationContextValue {
  activeLocation: Location | null
  locations: Location[]
  loading: boolean
  switchLocation: (locationId: string) => Promise<void>
  refreshLocations: () => Promise<void>
}

export const LocationContext = createContext<LocationContextValue | null>(null)

export function LocationProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [locations, setLocations] = useState<Location[]>([])
  const [activeLocation, setActiveLocation] = useState<Location | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user || !user.locationIds || user.locationIds.length === 0) {
      setLocations([])
      setActiveLocation(null)
      setLoading(false)
      return
    }

    setLoading(true)
    getLocationsById(user.locationIds).then((locs) => {
      setLocations(locs)

      // Determine active location
      let active = locs.find((l) => l.id === user.activeLocationId)
      if (!active && locs.length > 0) {
        active = locs[0]
        // Fix stale activeLocationId
        updateUser(user.id, { activeLocationId: active.id })
      }
      setActiveLocation(active ?? null)
      setLoading(false)
    })
  }, [user?.locationIds?.join(","), user?.activeLocationId])

  const switchLocation = useCallback(
    async (locationId: string) => {
      if (!user) return
      const target = locations.find((l) => l.id === locationId)
      if (!target) return

      await updateUser(user.id, { activeLocationId: locationId })
      setActiveLocation(target)
    },
    [user, locations]
  )

  const refreshLocations = useCallback(async () => {
    if (!user || !user.locationIds || user.locationIds.length === 0) return
    const locs = await getLocationsById(user.locationIds)
    setLocations(locs)
    const active = locs.find((l) => l.id === user.activeLocationId) ?? locs[0] ?? null
    setActiveLocation(active)
  }, [user])

  return (
    <LocationContext.Provider
      value={{ activeLocation, locations, loading, switchLocation, refreshLocations }}
    >
      {children}
    </LocationContext.Provider>
  )
}
