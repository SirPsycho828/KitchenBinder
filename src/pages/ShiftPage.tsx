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
import { ChevronRight, AlertTriangle, Clock as ClockIcon, MapPin, Users, FileText } from "lucide-react"
import { NextStepCard } from "@/components/ux/NextStepCard"
import { GuidanceTip } from "@/components/ux/GuidanceTip"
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
        <div className="rounded-[6px] border-l-3 border-l-destructive border border-destructive/20 bg-destructive/5 p-4">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-semibold text-destructive">
                {expired.length} expired credential{expired.length > 1 ? "s" : ""}
              </p>
              <div className="mt-1.5 space-y-1">
                {expired.slice(0, 2).map(c => (
                  <p key={c.id} className="text-xs text-destructive/80">
                    {isOwner && userMap[c.userId] ? `${userMap[c.userId]} — ` : ""}
                    {c.type === "other" && c.customLabel ? c.customLabel : CREDENTIAL_LABELS[c.type]}
                  </p>
                ))}
                {expired.length > 2 && (
                  <p className="text-xs text-destructive/70 font-medium">+{expired.length - 2} more</p>
                )}
              </div>
            </div>
            <Link to="/credentials" className="text-xs font-semibold text-destructive hover:underline shrink-0">
              View
            </Link>
          </div>
        </div>
      )}
      {expiring.length > 0 && (
        <div className="rounded-[6px] border-l-3 border-l-warning border border-warning/20 bg-warning/5 p-4">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-semibold text-warning">
                {expiring.length} expiring credential{expiring.length > 1 ? "s" : ""}
              </p>
              <div className="mt-1.5 space-y-1">
                {expiring.slice(0, 2).map(c => (
                  <p key={c.id} className="text-xs text-warning/80">
                    {isOwner && userMap[c.userId] ? `${userMap[c.userId]} — ` : ""}
                    {c.type === "other" && c.customLabel ? c.customLabel : CREDENTIAL_LABELS[c.type]}
                  </p>
                ))}
                {expiring.length > 2 && (
                  <p className="text-xs text-warning/70 font-medium">+{expiring.length - 2} more</p>
                )}
              </div>
            </div>
            <Link to="/credentials" className="text-xs font-semibold text-warning hover:underline shrink-0">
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
      <div className="rounded-[6px] border border-border bg-card p-6 text-center">
        <ClockIcon className="w-8 h-8 text-muted-foreground/40 mx-auto mb-2" />
        <p className="text-sm text-muted-foreground">
          No shifts yet. Start your first shift to begin building your compliance record.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <h2 className="font-heading text-base text-foreground font-semibold">Recent shifts</h2>
        <Link to="/history" className="text-xs font-semibold text-primary hover:underline">
          See all
        </Link>
      </div>
      <div className="rounded-[6px] border border-border bg-card overflow-hidden divide-y divide-border">
        {shifts.map(shift => {
          const dateLabel = formatRelativeDate(shift.closedAt?.toDate() ?? shift.openedAt.toDate(), timezone)
          const summary = shift.summary
          return (
            <Link
              key={shift.id}
              to={`/history/${shift.id}`}
              className="flex items-center justify-between px-4 py-3 hover:bg-muted/50 transition-colors"
            >
              <div className="flex flex-col gap-0.5">
                <span className="text-sm font-medium text-foreground">{shift.templateSnapshot.name}</span>
                <span className="text-xs text-muted-foreground">{dateLabel}</span>
              </div>
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                {summary && (
                  <>
                    <span className={summary.completedItems === summary.totalItems ? "text-success font-medium" : ""}>
                      {summary.completedItems}/{summary.totalItems}
                    </span>
                    {summary.flaggedItems > 0 && (
                      <span className="flex items-center gap-0.5 text-warning font-medium">
                        <AlertTriangle className="h-3 w-3" />
                        {summary.flaggedItems}
                      </span>
                    )}
                  </>
                )}
                <ChevronRight className="h-4 w-4 text-muted-foreground/50" />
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
  const { activeLocation, locations, switchLocation, refreshLocations } = useLocation()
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
    // Re-fetch locations from Firestore to pick up activeShiftId changes
    await refreshLocations()
  }, [refreshLocations])

  // Load shift + dashboard data whenever activeLocation changes (including after refreshLocations)
  useEffect(() => {
    if (!activeLocation?.id) return

    async function load() {
      setLoading(true)
      if (activeLocation!.activeShiftId) {
        const shift = await getShift(activeLocation!.id, activeLocation!.activeShiftId!)
        setActiveShift(shift)
      } else {
        setActiveShift(null)
      }

      const [credResult, shiftsResult] = await Promise.all([
        user?.role === "owner"
          ? Promise.all([
              getCredentialsForLocation(activeLocation!.id),
              getUsersForLocation(activeLocation!.id),
            ])
          : getCredentialsForUser(user!.id).then(c => [c, []] as [Credential[], User[]]),
        getClosedShifts(activeLocation!.id, 3),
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
    }

    load()
  }, [activeLocation, user?.role, user?.id])

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    )
  }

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

  if (activeShift && activeLocation && user) {
    return (
      <div className="flex-1 flex flex-col">
        <ActiveShiftView
          locationId={activeLocation.id}
          shiftId={activeShift.id}
          shift={activeShift}
          userId={user.id}
          onCloseShift={loadData}
        />
      </div>
    )
  }

  if (!user || !activeLocation) return null

  if (showOpenShiftFlow) {
    return (
      <div className="flex-1 flex flex-col">
        <button
          type="button"
          onClick={() => setShowOpenShiftFlow(false)}
          className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground px-4 pt-4 transition-colors"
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

  const showNamePrompt = user.role === "owner" && !activeLocation.name

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="p-4 space-y-4">
        {/* Greeting */}
        <div className="flex items-start justify-between">
          <div>
            <h1 className="font-heading text-2xl text-foreground font-semibold">
              {getGreeting(activeLocation.timezone)}
              {user.displayName ? `, ${user.displayName}` : ""}
            </h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              {activeLocation.name || kitchenTypeLabel(activeLocation.type)}
            </p>
            {locations.length > 1 && (
              <button
                type="button"
                onClick={() => setShowCrossLocation(true)}
                className="flex items-center gap-1 text-xs font-semibold text-primary hover:underline mt-1"
              >
                <MapPin className="h-3 w-3" />
                All locations
              </button>
            )}
          </div>
        </div>

        {user.role === "staff" && (
          <GuidanceTip id="staff-welcome">
            Tap "Start a shift" to open your daily checklist. Complete each item with readings and photos — your manager will review them in the shift history.
          </GuidanceTip>
        )}

        {showNamePrompt && <NamePromptCard />}

        {/* Setup guidance for new owners */}
        {user.role === "owner" && recentShifts.length === 0 && (
          <div className="space-y-2">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Getting started</p>
            {!activeLocation.name && (
              <NextStepCard
                title="Name your kitchen"
                description="Help your team identify this location"
                to="/settings/location"
                icon={<MapPin className="h-4 w-4" />}
              />
            )}
            <NextStepCard
              title="Invite your staff"
              description="Add team members so they can log shifts"
              to="/settings/staff"
              icon={<Users className="h-4 w-4" />}
            />
            <NextStepCard
              title="Review your template"
              description="Customize the checklist items for your shifts"
              to="/settings/templates"
              icon={<FileText className="h-4 w-4" />}
            />
          </div>
        )}

        {/* Start Shift CTA */}
        <button
          type="button"
          data-tour="start-shift"
          onClick={() => setShowOpenShiftFlow(true)}
          className="w-full text-left rounded-[6px] border-l-4 border-l-primary border border-border bg-card p-4 hover:shadow-md transition-all group"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="font-heading text-lg text-foreground font-semibold">Start a shift</p>
              <p className="text-xs text-muted-foreground mt-0.5">Open your shift checklist</p>
            </div>
            <ChevronRight className="h-5 w-5 text-primary group-hover:translate-x-0.5 transition-transform" />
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
