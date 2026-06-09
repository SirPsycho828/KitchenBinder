import { useState, useEffect, useCallback } from "react"
import { useNavigate } from "react-router"
import { collection, query, where, getDocs } from "firebase/firestore"
import { db } from "@/lib/firebase"
import { useLocation } from "@/hooks/useLocation"
import { getTemplatesForLocation } from "@/services/templates"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { GuidanceTip } from "@/components/ux/GuidanceTip"
import type { Template } from "@/types"

async function getAllTemplatesForLocation(locationId: string) {
  const q = query(collection(db, "templates"), where("locationId", "==", locationId))
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Template)
}

export function TemplateListPage() {
  const navigate = useNavigate()
  const { activeLocation } = useLocation()

  const [activeTemplates, setActiveTemplates] = useState<Template[]>([])
  const [inactiveTemplates, setInactiveTemplates] = useState<Template[]>([])
  const [loading, setLoading] = useState(true)
  const [showInactive, setShowInactive] = useState(false)

  const loadData = useCallback(async () => {
    if (!activeLocation?.id) return
    if (showInactive) {
      const all = await getAllTemplatesForLocation(activeLocation.id)
      setActiveTemplates(all.filter((t) => t.isActive))
      setInactiveTemplates(all.filter((t) => !t.isActive))
    } else {
      const active = await getTemplatesForLocation(activeLocation.id)
      setActiveTemplates(active)
      setInactiveTemplates([])
    }
  }, [activeLocation?.id, showInactive])

  useEffect(() => {
    setLoading(true)
    loadData().finally(() => setLoading(false))
  }, [loadData])

  const atCapacity = activeTemplates.length >= 10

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
        {/* Page header */}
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
          <h1 className="text-xl font-semibold text-foreground">Templates</h1>
        </div>

        {/* New Template button */}
        <div>
          {atCapacity ? (
            <p className="text-sm text-muted-foreground text-center py-2">
              Maximum 10 active templates
            </p>
          ) : (
            <Button
              variant="outline"
              className="w-full"
              onClick={() => navigate("/settings/templates/new")}
            >
              + New Template
            </Button>
          )}
        </div>

        {/* My Templates section */}
        <section>
          <h2 className="text-xs font-semibold text-muted-foreground mb-2">
            My templates ({activeTemplates.length})
          </h2>
          {activeTemplates.length === 0 ? (
            <div className="rounded-[6px] border border-border bg-card p-4">
              <p className="text-sm text-muted-foreground text-center">
                No templates yet. Create one or browse city templates below.
              </p>
            </div>
          ) : (
            <div className="rounded-[6px] border border-border bg-card overflow-hidden divide-y divide-border">
              {activeTemplates.map((template) => (
                <button
                  key={template.id}
                  type="button"
                  onClick={() => navigate(`/settings/templates/edit/${template.id}`)}
                  className="flex items-center justify-between w-full px-4 py-4 hover:bg-background active:bg-muted transition-colors text-left"
                >
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <span className="text-sm font-medium text-foreground truncate">
                      {template.name}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {template.items.length} {template.items.length === 1 ? "item" : "items"}
                    </span>
                  </div>
                  <span className="text-muted-foreground text-lg leading-none ml-3 shrink-0">
                    ›
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Guidance tip: prompt user to start a shift once templates exist */}
        {activeTemplates.length > 0 && (
          <GuidanceTip id="templates-start-shift">
            Your templates are ready. Head to the Shift tab to start logging with one of them.
          </GuidanceTip>
        )}

        {/* Show inactive toggle */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowInactive((prev) => !prev)}
            className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors ${
              showInactive ? "bg-primary" : "bg-muted"
            }`}
            role="switch"
            aria-checked={showInactive}
            aria-label="Show inactive templates"
          >
            <span
              className={`pointer-events-none block h-4 w-4 rounded-full bg-card shadow-sm ring-0 transition-transform ${
                showInactive ? "translate-x-4" : "translate-x-0"
              }`}
            />
          </button>
          <span className="text-sm text-muted-foreground">Show inactive</span>
        </div>

        {/* Inactive templates */}
        {showInactive && inactiveTemplates.length > 0 && (
          <section>
            <h2 className="text-xs font-semibold text-muted-foreground mb-2">
              Inactive ({inactiveTemplates.length})
            </h2>
            <div className="rounded-[6px] border border-border bg-card overflow-hidden divide-y divide-border">
              {inactiveTemplates.map((template) => (
                <button
                  key={template.id}
                  type="button"
                  onClick={() => navigate(`/settings/templates/edit/${template.id}`)}
                  className="flex items-center justify-between w-full px-4 py-4 hover:bg-background active:bg-muted transition-colors text-left"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <span className="text-sm font-medium text-foreground truncate">
                        {template.name}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {template.items.length}{" "}
                        {template.items.length === 1 ? "item" : "items"}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 ml-3">
                    <Badge className="bg-muted text-muted-foreground border-transparent hover:bg-muted">
                      Inactive
                    </Badge>
                    <span className="text-muted-foreground text-lg leading-none">›</span>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* City Templates card */}
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex flex-col gap-0.5">
              <p className="text-sm font-medium text-foreground">City Templates</p>
              <p className="text-xs text-muted-foreground">
                Browse templates for your city
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate("/settings/templates/browse")}
              className="text-sm font-medium text-primary hover:text-primary/80 transition-colors shrink-0"
            >
              Browse &rarr;
            </button>
          </div>
        </Card>
      </div>
    </div>
  )
}
