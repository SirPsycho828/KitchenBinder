import { useState, useEffect } from "react"
import { toast } from "sonner"
import { getTemplatesForLocation, getTemplate } from "@/services/templates"
import { getCredentialsForUser } from "@/services/credentials"
import { openShift } from "@/services/shifts"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import type { Template, TemplateSnapshot } from "@/types"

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
  const [templates, setTemplates] = useState<Template[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [loadingTemplates, setLoadingTemplates] = useState(true)
  const [expiredCredential, setExpiredCredential] = useState(false)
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
        // Auto-select if exactly one template
        if (tmpl.length === 1) {
          setSelectedId(tmpl[0].id)
        }
        const hasExpired = creds.some((c) => c.status === "expired")
        setExpiredCredential(hasExpired)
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
      // Build TemplateSnapshot (omit createdAt, updatedAt, isActive)
      const snapshot: TemplateSnapshot = {
        id: fullTemplate.id,
        locationId: fullTemplate.locationId,
        name: fullTemplate.name,
        source: fullTemplate.source,
        kitchenType: fullTemplate.kitchenType,
        cityCode: fullTemplate.cityCode,
        items: fullTemplate.items,
      }
      await openShift(locationId, userId, selectedId, snapshot)
      toast.success("Shift started")
      onShiftOpened()
    } catch {
      toast.error("Failed to start shift")
    } finally {
      setStarting(false)
    }
  }

  if (loadingTemplates) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    )
  }

  // Blocking state: staff with expired credential
  if (expiredCredential && userRole === "staff") {
    return (
      <div className="flex-1 flex flex-col items-center justify-center px-6 text-center gap-3">
        <p className="text-sm font-medium text-destructive">
          You have an expired credential. Contact your manager.
        </p>
      </div>
    )
  }

  return (
    <div className="flex-1 flex flex-col px-4 pt-6 pb-8 gap-6">
      <div>
        <h1 className="text-xl font-semibold">Start a Shift</h1>
        {templates.length > 1 && (
          <p className="text-sm text-neutral-500 mt-1">Pick a checklist</p>
        )}
      </div>

      {/* Owner with expired credential — non-blocking warning */}
      {expiredCredential && userRole === "owner" && (
        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="pt-4 pb-4">
            <p className="text-sm text-amber-800">
              You have an expired credential. Update it in Settings to stay compliant.
            </p>
          </CardContent>
        </Card>
      )}

      {templates.length === 0 ? (
        <div className="flex-1 flex items-center justify-center">
          <p className="text-sm text-neutral-500 text-center">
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
                      "w-full text-left rounded-xl border p-4 transition-colors",
                      isSelected
                        ? "border-primary bg-primary/5"
                        : "border-neutral-200 bg-white hover:border-neutral-300",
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
