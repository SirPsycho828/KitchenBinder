import { useState, useEffect } from "react"
import { useNavigate } from "react-router"
import { useLocation } from "@/hooks/useLocation"
import { getOverridesForLocation } from "@/services/overrides"
import { getCredentialsForLocation } from "@/services/credentials"
import { getUsersForLocation } from "@/services/users"
import { PageIntro } from "@/components/ux/PageIntro"
import { ShieldCheck } from "lucide-react"
import type { Override } from "@/types"

const REASON_LABELS: Record<string, string> = {
  renewal_in_progress: "Renewal in progress",
  appointment_scheduled: "Appointment scheduled",
  waiting_replacement: "Waiting for replacement",
  emergency_staffing: "Emergency staffing",
  other: "Other",
}

const CREDENTIAL_LABELS: Record<string, string> = {
  food_handler: "Food Handler Card",
  servsafe: "ServSafe Certificate",
  business_license: "Business License",
  health_permit: "Health Permit",
  other: "Other",
}

function formatDateTime(ts: { toDate(): Date } | null | undefined): string {
  if (!ts) return "—"
  const d = ts.toDate()
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  })
}

export function AuditLogPage() {
  const navigate = useNavigate()
  const { activeLocation } = useLocation()

  const [overrides, setOverrides] = useState<Override[]>([])
  const [userMap, setUserMap] = useState<Record<string, string>>({})
  const [credTypeMap, setCredTypeMap] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!activeLocation?.id) {
      setLoading(false)
      return
    }

    const locationId = activeLocation.id

    Promise.all([
      getOverridesForLocation(locationId),
      getUsersForLocation(locationId),
      getCredentialsForLocation(locationId),
    ]).then(([overrideList, userList, credList]) => {
      setOverrides(overrideList)

      const uMap: Record<string, string> = {}
      for (const u of userList) {
        uMap[u.id] = u.displayName
      }
      setUserMap(uMap)

      const cMap: Record<string, string> = {}
      for (const c of credList) {
        cMap[c.id] = c.type
      }
      setCredTypeMap(cMap)

      setLoading(false)
    })
  }, [activeLocation?.id])

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center min-h-screen">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-lg mx-auto p-4 space-y-4">
        {/* Header */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate("/settings")}
            className="text-muted-foreground hover:text-foreground transition-colors p-1 -ml-1"
            aria-label="Back to Settings"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
          <h1 className="text-xl font-semibold text-foreground">Override Audit Log</h1>
        </div>

        {/* UX-010: Page intro */}
        <PageIntro>
          When a shift is opened with expired credentials, the owner records an override. This log tracks every override for compliance records.
        </PageIntro>

        {/* UX-017: Aggregate count */}
        {overrides.length > 0 && (
          <p className="text-xs text-muted-foreground">{overrides.length} override{overrides.length !== 1 ? "s" : ""} recorded</p>
        )}

        {/* List */}
        {overrides.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center px-4">
            <div className="h-12 w-12 rounded-[6px] bg-muted flex items-center justify-center mb-3">
              <ShieldCheck className="h-6 w-6 text-muted-foreground" />
            </div>
            <p className="text-sm font-medium text-foreground">No overrides yet</p>
            <p className="text-xs text-muted-foreground mt-1">
              Overrides are recorded when shifts are opened with expired credentials. Nothing to show yet.
            </p>
          </div>
        ) : (
          <div className="rounded-[6px] border border-border bg-card overflow-hidden divide-y divide-border">
            {overrides.map((override) => {
              const staffName = userMap[override.userId] ?? "Unknown"
              const credType = credTypeMap[override.credentialId]
              const credLabel = credType
                ? (CREDENTIAL_LABELS[credType] ?? credType)
                : "—"
              const reasonLabel =
                REASON_LABELS[override.reason] ?? override.reason
              const detail =
                override.reasonDetail?.trim() ? override.reasonDetail.trim() : "—"

              return (
                <div key={override.id} className="p-4 space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-medium text-foreground">{staffName}</p>
                    <p className="text-xs text-muted-foreground shrink-0">
                      {formatDateTime(override.createdAt as { toDate(): Date } | null)}
                    </p>
                  </div>

                  <p className="text-sm text-foreground">{credLabel}</p>

                  <div className="flex flex-wrap gap-x-4 gap-y-0.5">
                    <p className="text-xs text-muted-foreground">
                      <span className="font-medium text-muted-foreground">Expired:</span>{" "}
                      {override.daysExpired} day{override.daysExpired !== 1 ? "s" : ""}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      <span className="font-medium text-muted-foreground">Reason:</span>{" "}
                      {reasonLabel}
                    </p>
                  </div>

                  {detail !== "—" && (
                    <p className="text-xs text-muted-foreground italic">{detail}</p>
                  )}
                  {detail === "—" && (
                    <p className="text-xs text-muted-foreground">No additional detail</p>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
