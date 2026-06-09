import { useState, useEffect } from "react"
import { useNavigate, Link } from "react-router"
import { AlertTriangle } from "lucide-react"
import { toast } from "sonner"
import { getTemplatesForLocation, getTemplate } from "@/services/templates"
import { getCredentialsForUser } from "@/services/credentials"
import { openShift } from "@/services/shifts"
import { updateOverrideShiftId } from "@/services/overrides"
import { OverrideDialog } from "@/components/OverrideDialog"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import type { Template, TemplateSnapshot, Credential, CredentialType } from "@/types"

const CREDENTIAL_LABELS: Record<CredentialType, string> = {
  food_handler: "Food Handler Card",
  servsafe: "ServSafe Certificate",
  business_license: "Business License",
  health_permit: "Health Permit",
  other: "Other",
}

interface OpenShiftFlowProps {
  locationId: string
  userId: string
  userRole: "owner" | "staff"
  onShiftOpened: () => void
}

export function OpenShiftFlow({
  locationId,
  userId,
  userRole,
  onShiftOpened,
}: OpenShiftFlowProps) {
  const navigate = useNavigate()
  const [templates, setTemplates] = useState<Template[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [loadingTemplates, setLoadingTemplates] = useState(true)

  // Expired credential tracking for staff
  const [expiredCredential, setExpiredCredential] = useState(false)

  // Expired credentials list for owner override flow
  const [expiredCreds, setExpiredCreds] = useState<Credential[]>([])
  // Index into expiredCreds for the current override dialog
  const [overrideIndex, setOverrideIndex] = useState(0)
  // Whether owner has acknowledged the expired cred warning and is now overriding
  const [overrideDialogOpen, setOverrideDialogOpen] = useState(false)
  // Accumulated override IDs to back-fill shiftId after shift is created
  const [pendingOverrideIds, setPendingOverrideIds] = useState<string[]>([])
  // Whether all overrides are done and we should proceed to start the shift
  const [overridesComplete, setOverridesComplete] = useState(false)

  const [starting, setStarting] = useState(false)

  useEffect(() => {
    async function load() {
      setLoadingTemplates(true)
      try {
        const [tmpl, creds] = await Promise.all([
          getTemplatesForLocation(locationId),
          getCredentialsForUser(userId),
        ])
        setTemplates(tmpl)
        if (tmpl.length === 1) {
          setSelectedId(tmpl[0].id)
        }
        const expired = creds.filter((c) => c.status === "expired")
        setExpiredCredential(expired.length > 0)
        setExpiredCreds(expired)
      } catch {
        toast.error("Failed to load shift data")
      } finally {
        setLoadingTemplates(false)
      }
    }
    load()
  }, [locationId, userId])

  async function handleStartShift() {
    if (!selectedId) return
    setStarting(true)
    try {
      const fullTemplate = await getTemplate(selectedId)
      if (!fullTemplate) {
        toast.error("Template not found")
        return
      }
      const snapshot: TemplateSnapshot = {
        id: fullTemplate.id,
        locationId: fullTemplate.locationId,
        name: fullTemplate.name,
        source: fullTemplate.source,
        kitchenType: fullTemplate.kitchenType,
        cityCode: fullTemplate.cityCode,
        items: fullTemplate.items,
      }
      const shiftId = await openShift(locationId, userId, selectedId, snapshot)
      // Back-fill shiftId on all override records created during this flow
      if (pendingOverrideIds.length > 0) {
        await Promise.all(
          pendingOverrideIds.map((oid) => updateOverrideShiftId(oid, shiftId))
        )
      }
      toast.success("Shift started")
      onShiftOpened()
    } catch {
      toast.error("Failed to start shift")
    } finally {
      setStarting(false)
    }
  }

  function handleOverrideComplete(overrideId: string) {
    const newIds = [...pendingOverrideIds, overrideId]
    setPendingOverrideIds(newIds)
    setOverrideDialogOpen(false)

    const nextIndex = overrideIndex + 1
    if (nextIndex < expiredCreds.length) {
      // More expired creds — move to next
      setOverrideIndex(nextIndex)
      setOverrideDialogOpen(true)
    } else {
      // All overrides done — allow shift to start
      setOverridesComplete(true)
    }
  }

  // --- Loading ---
  if (loadingTemplates) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    )
  }

  // --- Blocking: staff with expired credential ---
  if (expiredCredential && userRole === "staff") {
    return (
      <div className="flex-1 flex flex-col items-center justify-center px-6 text-center gap-4">
        <div className="h-12 w-12 rounded-[6px] bg-destructive/10 flex items-center justify-center">
          <AlertTriangle className="h-6 w-6 text-destructive" />
        </div>
        <div>
          <p className="text-sm font-semibold text-destructive">Expired credential</p>
          <p className="text-xs text-muted-foreground mt-1">
            You can't open a shift until your credentials are renewed. Check your status or ask your manager to override.
          </p>
        </div>
        <Link to="/credentials" className="text-sm font-semibold text-primary hover:underline">
          View your credentials
        </Link>
      </div>
    )
  }

  // --- Blocking: owner with expired credentials (pre-override) ---
  if (expiredCreds.length > 0 && userRole === "owner" && !overridesComplete) {
    const currentCred = expiredCreds[overrideIndex]
    return (
      <div className="flex-1 flex flex-col px-4 pt-6 pb-8 gap-5">
        <div>
          <h1 className="text-xl font-semibold">Expired Credentials</h1>
          <p className="text-sm text-muted-foreground mt-1">
            The following{" "}
            {expiredCreds.length === 1 ? "credential has" : "credentials have"} expired
          </p>
        </div>

        <div className="flex flex-col gap-3">
          {expiredCreds.map((cred) => {
            const label =
              cred.type === "other" && cred.customLabel
                ? cred.customLabel
                : CREDENTIAL_LABELS[cred.type]
            const expiryDate = cred.expiresAt.toDate().toLocaleDateString(undefined, {
              year: "numeric",
              month: "short",
              day: "numeric",
            })
            return (
              <Card key={cred.id} className="border-red-200 bg-red-50">
                <CardContent className="pt-3 pb-3">
                  <p className="text-sm font-medium text-red-900">{label}</p>
                  <p className="text-xs text-red-700 mt-0.5">Expired {expiryDate}</p>
                </CardContent>
              </Card>
            )
          })}
        </div>

        <div className="mt-auto flex flex-col gap-3">
          <Button
            variant="outline"
            className="w-full"
            onClick={() => navigate("/credentials")}
          >
            Update Credential
          </Button>
          <Button
            variant="destructive"
            className="w-full"
            onClick={() => setOverrideDialogOpen(true)}
          >
            Override and Start Shift
          </Button>
        </div>

        {/* Override dialog — steps through each expired credential */}
        {overrideDialogOpen && currentCred && (
          <OverrideDialog
            open={overrideDialogOpen}
            onClose={() => setOverrideDialogOpen(false)}
            credential={currentCred}
            locationId={locationId}
            userId={userId}
            onOverrideComplete={handleOverrideComplete}
          />
        )}
      </div>
    )
  }

  // --- Normal shift start (no expired creds, or all overrides complete) ---
  return (
    <div className="flex-1 flex flex-col px-4 pt-6 pb-8 gap-6">
      <div>
        <h1 className="text-xl font-semibold">Start a Shift</h1>
        <p className="text-sm text-muted-foreground mt-1">Pick a checklist template to start logging. All items will be timestamped.</p>
      </div>

      {templates.length === 0 ? (
        <div className="flex-1 flex items-center justify-center">
          <p className="text-sm text-muted-foreground text-center">
            No templates found. Create one in Settings &gt; Templates.
          </p>
        </div>
      ) : (
        <>
          {/* Template list — only shown when more than 1 */}
          {templates.length > 1 && (
            <div className="flex flex-col gap-3">
              {templates.map((t) => {
                const isSelected = selectedId === t.id
                return (
                  <button
                    key={t.id}
                    onClick={() => setSelectedId(t.id)}
                    className={[
                      "w-full text-left rounded-[6px] border p-4 transition-colors",
                      isSelected
                        ? "border-primary bg-primary/5"
                        : "border-border bg-card hover:border-border",
                    ].join(" ")}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-sm">{t.name}</span>
                      <Badge variant="secondary" className="shrink-0">
                        {t.items.length} {t.items.length === 1 ? "item" : "items"}
                      </Badge>
                    </div>
                  </button>
                )
              })}
            </div>
          )}

          {/* Single template — show name as confirmation */}
          {templates.length === 1 && (
            <Card>
              <CardContent className="pt-4 pb-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-sm">{templates[0].name}</span>
                  <Badge variant="secondary">
                    {templates[0].items.length}{" "}
                    {templates[0].items.length === 1 ? "item" : "items"}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          )}

          <div className="mt-auto">
            <Button
              className="w-full"
              disabled={!selectedId || starting}
              onClick={handleStartShift}
            >
              {starting ? "Starting..." : "Start Shift"}
            </Button>
          </div>
        </>
      )}
    </div>
  )
}
