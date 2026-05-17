import { useState, useEffect } from "react"
import { Link } from "react-router"
import { getShift } from "@/services/shifts"
import { getCredentialsForLocation, computeCredentialStatus } from "@/services/credentials"
import type { Location, User, Shift, Credential } from "@/types"

const KITCHEN_TYPE_LABELS: Record<string, string> = {
  food_truck: "Food Truck",
  ghost_kitchen: "Ghost Kitchen",
  commissary: "Commissary Kitchen",
  small_kitchen: "Small Kitchen",
}

function kitchenTypeLabel(type: string): string {
  return KITCHEN_TYPE_LABELS[type] ?? type
}

interface LocationStatus {
  location: Location
  activeShift: Shift | null
  expiredCount: number
  expiringCount: number
  loading: boolean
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

function sortByPriority(a: LocationStatus, b: LocationStatus): number {
  const alertsA = a.expiredCount + a.expiringCount
  const alertsB = b.expiredCount + b.expiringCount
  // Credential alerts first (more alerts = higher priority)
  if (alertsA !== alertsB) return alertsB - alertsA
  // Then active shifts before idle
  if (a.activeShift && !b.activeShift) return -1
  if (!a.activeShift && b.activeShift) return 1
  // Then alphabetical by name
  return (a.location.name || "").localeCompare(b.location.name || "")
}

function AggregateSummary({ statuses }: { statuses: LocationStatus[] }) {
  const activeShifts = statuses.filter((s) => s.activeShift !== null).length
  const totalExpired = statuses.reduce((sum, s) => sum + s.expiredCount, 0)
  const totalExpiring = statuses.reduce((sum, s) => sum + s.expiringCount, 0)
  const totalAlerts = totalExpired + totalExpiring

  return (
    <div className="grid grid-cols-3 gap-3">
      <div className="rounded-[6px] border border-border bg-card p-3 text-center">
        <p className="text-2xl font-bold text-primary">{activeShifts}</p>
        <p className="text-xs text-muted-foreground mt-0.5">Active Shifts</p>
      </div>
      <div className={`rounded-[6px] border p-3 text-center ${totalAlerts > 0 ? "border-red-200 bg-red-50" : "border-border bg-card"}`}>
        <p className={`text-2xl font-bold ${totalAlerts > 0 ? "text-red-700" : "text-muted-foreground"}`}>{totalAlerts}</p>
        <p className="text-xs text-muted-foreground mt-0.5">Credential Alerts</p>
      </div>
      <div className="rounded-[6px] border border-border bg-card p-3 text-center">
        <p className="text-2xl font-bold text-foreground">{statuses.length}</p>
        <p className="text-xs text-muted-foreground mt-0.5">Locations</p>
      </div>
    </div>
  )
}

function LocationStatusCard({
  status,
  onSelect,
}: {
  status: LocationStatus
  onSelect: () => void
}) {
  const { location, activeShift, expiredCount, expiringCount, loading } = status
  const alertCount = expiredCount + expiringCount

  return (
    <button
      type="button"
      onClick={onSelect}
      className="w-full text-left rounded-[6px] border border-border bg-card p-4 hover:bg-background transition-colors active:bg-muted"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          {/* Location name and type */}
          <div className="flex items-center gap-2">
            <span
              className={`inline-block h-2.5 w-2.5 rounded-full shrink-0 ${
                activeShift ? "bg-green-500" : "bg-neutral-300"
              }`}
              title={activeShift ? "Shift active" : "No active shift"}
            />
            <h3 className="text-sm font-semibold text-foreground truncate">
              {location.name || "Unnamed Location"}
            </h3>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5 ml-[18px]">
            {kitchenTypeLabel(location.type)}
          </p>

          {/* Status badges */}
          {!loading && (
            <div className="flex items-center gap-2 mt-2 ml-[18px]">
              {activeShift && (
                <span className="inline-flex items-center rounded-full bg-primary/5 border border-primary/20 px-2 py-0.5 text-xs font-medium text-primary">
                  Shift open
                </span>
              )}
              {expiredCount > 0 && (
                <span className="inline-flex items-center rounded-full bg-red-50 border border-red-200 px-2 py-0.5 text-xs font-medium text-red-700">
                  {expiredCount} expired
                </span>
              )}
              {expiringCount > 0 && (
                <span className="inline-flex items-center rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-xs font-medium text-amber-700">
                  {expiringCount} expiring
                </span>
              )}
              {!activeShift && alertCount === 0 && (
                <span className="text-xs text-muted-foreground">No active shift</span>
              )}
            </div>
          )}
          {loading && (
            <div className="mt-2 ml-[18px]">
              <div className="h-4 w-24 bg-muted rounded animate-pulse" />
            </div>
          )}
        </div>

        {/* Chevron */}
        <svg
          className="h-5 w-5 text-muted-foreground shrink-0 mt-0.5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
        </svg>
      </div>
    </button>
  )
}

export function CrossLocationDashboard({
  locations,
  user,
  onSelectLocation,
}: {
  locations: Location[]
  user: User
  onSelectLocation: (locationId: string) => void
}) {
  const [statuses, setStatuses] = useState<LocationStatus[]>(
    locations.map((loc) => ({
      location: loc,
      activeShift: null,
      expiredCount: 0,
      expiringCount: 0,
      loading: true,
    }))
  )

  useEffect(() => {
    let cancelled = false

    async function fetchLocationStatus(loc: Location): Promise<LocationStatus> {
      const [shift, credentials] = await Promise.all([
        loc.activeShiftId
          ? getShift(loc.id, loc.activeShiftId)
          : Promise.resolve(null),
        getCredentialsForLocation(loc.id),
      ])

      const expiredCount = credentials.filter(
        (c: Credential) => computeCredentialStatus(c.expiresAt.toDate()) === "expired"
      ).length
      const expiringCount = credentials.filter(
        (c: Credential) => computeCredentialStatus(c.expiresAt.toDate()) === "expiring_soon"
      ).length

      return {
        location: loc,
        activeShift: shift,
        expiredCount,
        expiringCount,
        loading: false,
      }
    }

    Promise.all(locations.map(fetchLocationStatus)).then((results) => {
      if (!cancelled) {
        setStatuses(results)
      }
    })

    return () => {
      cancelled = true
    }
  }, [locations])

  // Use first location's timezone for greeting (arbitrary but consistent)
  const timezone = locations[0]?.timezone ?? "America/Chicago"
  const sortedStatuses = [...statuses].sort(sortByPriority)
  const isLoading = statuses.some((s) => s.loading)

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-lg mx-auto p-4 space-y-4">
        {/* Greeting header */}
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-xl font-semibold text-foreground">
              {getGreeting(timezone)}
              {user.displayName ? `, ${user.displayName}` : ""}
            </h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              {locations.length} locations
            </p>
          </div>
          <Link
            to="/settings"
            className="p-2 -mr-2 text-muted-foreground hover:text-muted-foreground transition-colors"
            aria-label="Settings"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.325.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.241-.438.613-.43.992a7.723 7.723 0 010 .255c-.008.378.137.75.43.991l1.004.827c.424.35.534.955.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.47 6.47 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.281c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.019-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.991a6.932 6.932 0 010-.255c.007-.38-.138-.751-.43-.992l-1.004-.827a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.086.22-.128.332-.183.582-.495.644-.869l.214-1.28z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </Link>
        </div>

        {/* Aggregate summary */}
        {!isLoading && <AggregateSummary statuses={statuses} />}
        {isLoading && (
          <div className="grid grid-cols-3 gap-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="rounded-[6px] border border-border bg-card p-3">
                <div className="h-8 w-10 bg-muted rounded animate-pulse mx-auto" />
                <div className="h-3 w-16 bg-muted rounded animate-pulse mx-auto mt-2" />
              </div>
            ))}
          </div>
        )}

        {/* Location heading */}
        <h2 className="text-sm font-semibold text-foreground">Your Locations</h2>

        {/* Location cards */}
        <div className="space-y-3">
          {sortedStatuses.map((status) => (
            <LocationStatusCard
              key={status.location.id}
              status={status}
              onSelect={() => onSelectLocation(status.location.id)}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
