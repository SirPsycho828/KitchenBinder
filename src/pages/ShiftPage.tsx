import { useState, useEffect, useCallback } from "react"
import { Link } from "react-router"
import { useAuth } from "@/hooks/useAuth"
import { useLocation } from "@/hooks/useLocation"
import { getShift, getClosedShifts } from "@/services/shifts"
import { getCredentialsForLocation, getCredentialsForUser, computeCredentialStatus } from "@/services/credentials"
import { getUsersForLocation } from "@/services/users"
import { NamePromptCard } from "@/components/NamePromptCard"
import { OpenShiftFlow } from "@/pages/shift/OpenShiftFlow"
import { ActiveShiftView } from "@/pages/shift/ActiveShiftView"
import { CrossLocationDashboard } from "@/pages/CrossLocationDashboard"
import type { Shift, Credential, CredentialType, User } from "@/types"

const KITCHEN_TYPE_LABELS: Record<string, string> = {
  food_truck: "Food Truck",
  ghost_kitchen: "Ghost Kitchen",
  commissary: "Commissary Kitchen",
  small_kitchen: "Small Kitchen",
}

function kitchenTypeLabel(type: string): string {
  return KITCHEN_TYPE_LABELS[type] ?? type
}

function formatRelativeDate(date: Date, timezone: string): string {
  const now = new Date()
  const todayStr = now.toLocaleDateString("en-US", { timeZone: timezone })
  const dateStr = date.toLocaleDateString("en-US", { timeZone: timezone })

  const yesterday = new Date(now)
  yesterday.setDate(yesterday.getDate() - 1)
  const yesterdayStr = yesterday.toLocaleDateString("en-US", { timeZone: timezone })

  if (dateStr === todayStr) return "Today"
  if (dateStr === yesterdayStr) return "Yesterday"
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: timezone })
}

const CREDENTIAL_LABELS: Record<CredentialType, string> = {
  food_handler: "Food Handler Card",
  servsafe: "ServSafe Certificate",
  business_license: "Business License",
  health_permit: "Health Permit",
  other: "Other",
}

function CredentialAlerts({
  credentials,
  userMap,
  isOwner,
}: {
  credentials: Credential[]
  userMap: Record<string, string>
  isOwner: boolean
}) {
  const expired = credentials.filter(c => computeCredentialStatus(c.expiresAt.toDate()) === "expired")
  const expiring = credentials.filter(c => computeCredentialStatus(c.expiresAt.toDate()) === "expiring_soon")

  return (
    <>
      {expired.length > 0 && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-semibold text-red-900">
                {expired.length} expired credential{expired.length > 1 ? "s" : ""}
              </p>
              <div className="mt-1.5 space-y-1">
                {expired.slice(0, 2).map(c => (
                  <p key={c.id} className="text-xs text-red-700">
                    {isOwner && userMap[c.userId] ? `${userMap[c.userId]} — ` : ""}
                    {c.type === "other" && c.customLabel ? c.customLabel : CREDENTIAL_LABELS[c.type]}
                  </p>
                ))}
                {expired.length > 2 && (
                  <p className="text-xs text-red-600 font-medium">+{expired.length - 2} more</p>
                )}
              </div>
            </div>
            <Link to="/credentials" className="text-xs font-medium text-red-700 hover:text-red-900 shrink-0">
              View
            </Link>
          </div>
        </div>
      )}
      {expiring.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-semibold text-amber-900">
                {expiring.length} expiring credential{expiring.length > 1 ? "s" : ""}
              </p>
              <div className="mt-1.5 space-y-1">
                {expiring.slice(0, 2).map(c => (
                  <p key={c.id} className="text-xs text-amber-700">
                    {isOwner && userMap[c.userId] ? `${userMap[c.userId]} — ` : ""}
                    {c.type === "other" && c.customLabel ? c.customLabel : CREDENTIAL_LABELS[c.type]}
                  </p>
                ))}
                {expiring.length > 2 && (
                  <p className="text-xs text-amber-600 font-medium">+{expiring.length - 2} more</p>
                )}
              </div>
            </div>
            <Link to="/credentials" className="text-xs font-medium text-amber-700 hover:text-amber-900 shrink-0">
              View
            </Link>
          </div>
        </div>
      )}
    </>
  )
}

function RecentShiftsSection({
  shifts,
  timezone,
}: {
  shifts: Shift[]
  timezone: string
}) {
  if (shifts.length === 0) {
    return (
      <div className="rounded-xl border border-neutral-200 bg-white p-4">
        <p className="text-sm text-neutral-500 text-center">
          No shifts yet. Start your first shift to begin building your compliance record.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-neutral-700">Recent Shifts</h2>
        <Link to="/history" className="text-xs font-medium text-primary hover:underline">
          See all history
        </Link>
      </div>
      <div className="rounded-xl border border-neutral-200 bg-white overflow-hidden divide-y divide-neutral-100">
        {shifts.map(shift => {
          const dateLabel = formatRelativeDate(shift.closedAt?.toDate() ?? shift.openedAt.toDate(), timezone)
          const summary = shift.summary
          return (
            <Link
              key={shift.id}
              to={`/history/${shift.id}`}
              className="flex items-center justify-between px-4 py-3 hover:bg-neutral-50 transition-colors"
            >
              <div className="flex flex-col gap-0.5">
                <span className="text-sm font-medium text-neutral-900">{shift.templateSnapshot.name}</span>
                <span className="text-xs text-neutral-500">{dateLabel}</span>
              </div>
              <div className="flex items-center gap-3 text-xs text-neutral-500">
                {summary && (
                  <>
                    <span>{summary.completedItems}/{summary.totalItems}</span>
                    {summary.photoCount > 0 && (
                      <span className="flex items-center gap-0.5">
                        <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" />
                          <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0z" />
                        </svg>
                        {summary.photoCount}
                      </span>
                    )}
                    {summary.flaggedItems > 0 && (
                      <span className="flex items-center gap-0.5 text-amber-600">
                        <svg className="h-3.5 w-3.5" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M3 2a1 1 0 011-1h1v18H3a1 1 0 01-1-1V2zm3 0h8.586a1 1 0 01.707 1.707L12 7l3.293 3.293a1 1 0 01-.707 1.707H6V2z" />
                        </svg>
                        {summary.flaggedItems}
                      </span>
                    )}
                  </>
                )}
                <svg className="h-4 w-4 text-neutral-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                </svg>
              </div>
            </Link>
          )
        })}
      </div>
    </div>
  )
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
  const { activeLocation, locations, switchLocation } = useLocation()
  const [activeShift, setActiveShift] = useState<Shift | null>(null)
  const [loading, setLoading] = useState(true)
  const [showOpenShiftFlow, setShowOpenShiftFlow] = useState(false)
  const [alertCredentials, setAlertCredentials] = useState<Credential[]>([])
  const [userMap, setUserMap] = useState<Record<string, string>>({})
  const [recentShifts, setRecentShifts] = useState<Shift[]>([])
  const [showCrossLocation, setShowCrossLocation] = useState(
    () => user?.role === "owner" && (locations?.length ?? 0) > 1
  )

  const loadData = useCallback(async () => {
    if (!activeLocation?.id) return
    setLoading(true)
    if (activeLocation.activeShiftId) {
      const shift = await getShift(activeLocation.id, activeLocation.activeShiftId)
      setActiveShift(shift)
    } else {
      setActiveShift(null)
    }

    // Load dashboard data
    const [credResult, shiftsResult] = await Promise.all([
      user?.role === "owner"
        ? Promise.all([
            getCredentialsForLocation(activeLocation.id),
            getUsersForLocation(activeLocation.id),
          ])
        : getCredentialsForUser(user!.id).then(c => [c, []] as [Credential[], User[]]),
      getClosedShifts(activeLocation.id, 3),
    ])

    const [creds, users] = credResult as [Credential[], User[]]
    const alertCreds = creds.filter(c => {
      const status = computeCredentialStatus(c.expiresAt.toDate())
      return status === "expired" || status === "expiring_soon"
    })
    setAlertCredentials(alertCreds)
    setUserMap(Object.fromEntries(users.map(u => [u.id, u.displayName])))
    setRecentShifts(shiftsResult.shifts)

    setLoading(false)
  }, [activeLocation?.id, user?.role, user?.id])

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

  // Multi-location owner hub view
  if (showCrossLocation && user?.role === "owner" && locations.length > 1) {
    return (
      <CrossLocationDashboard
        locations={locations}
        user={user}
        onSelectLocation={async (locationId) => {
          await switchLocation(locationId)
          setShowCrossLocation(false)
        }}
      />
    )
  }

  // Active shift → show ActiveShiftView
  if (activeShift && activeLocation && user) {
    return (
      <ActiveShiftView
        locationId={activeLocation.id}
        shiftId={activeShift.id}
        shift={activeShift}
        userId={user.id}
        onCloseShift={loadData}
      />
    )
  }

  if (!user || !activeLocation) return null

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
          locationId={activeLocation.id}
          userId={user.id}
          userRole={user.role}
          onShiftOpened={loadData}
        />
      </div>
    )
  }

  // Dashboard
  const showNamePrompt = user.role === "owner" && !activeLocation.name

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-lg mx-auto p-4 space-y-4">
        {/* Greeting header */}
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-xl font-semibold text-neutral-900">
              {getGreeting(activeLocation.timezone)}
              {user.displayName ? `, ${user.displayName}` : ""}
            </h1>
            <p className="text-sm text-neutral-500 mt-0.5">
              {activeLocation.name || kitchenTypeLabel(activeLocation.type)}
            </p>
            {locations.length > 1 && (
              <button
                type="button"
                onClick={() => setShowCrossLocation(true)}
                className="flex items-center gap-1 text-xs font-medium text-primary hover:underline mt-1"
              >
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
                </svg>
                All locations
              </button>
            )}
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

        {/* Credential Alerts */}
        {alertCredentials.length > 0 && (
          <CredentialAlerts
            credentials={alertCredentials}
            userMap={userMap}
            isOwner={user.role === "owner"}
          />
        )}

        {/* Recent Shifts */}
        <RecentShiftsSection shifts={recentShifts} timezone={activeLocation.timezone} />
      </div>
    </div>
  )
}
