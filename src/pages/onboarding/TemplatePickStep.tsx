import { useEffect, useState } from "react"
import { ArrowLeft, ChevronDown, ChevronUp } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { getSystemTemplatesForOnboarding } from "@/services/templates"
import type { KitchenType, CityCode, Template } from "@/types"

interface TemplatePickStepProps {
  kitchenType: KitchenType
  cityCode: CityCode
  selectedTemplateId: string | null
  onSelect: (id: string) => void
  onSubmit: () => void
  onBack: () => void
}

export function TemplatePickStep({
  kitchenType,
  cityCode,
  selectedTemplateId,
  onSelect,
  onSubmit,
  onBack,
}: TemplatePickStepProps) {
  const [templates, setTemplates] = useState<Template[]>([])
  const [loading, setLoading] = useState(true)
  const [expandedId, setExpandedId] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setLoading(true)

    getSystemTemplatesForOnboarding(kitchenType, cityCode)
      .then((results) => {
        if (!cancelled) {
          setTemplates(results)
          setLoading(false)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setTemplates([])
          setLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [kitchenType, cityCode])

  const togglePreview = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id))
  }

  return (
    <div className="flex flex-1 flex-col px-6 pt-6 pb-6">
      <button
        type="button"
        onClick={onBack}
        className="flex items-center gap-1 text-sm text-muted-foreground mb-6 min-h-[44px] self-start"
      >
        <ArrowLeft className="h-4 w-4" />
        Back
      </button>

      <h1 className="text-2xl font-bold text-center mb-2">
        Pick a starting checklist
      </h1>
      <p className="text-sm text-muted-foreground text-center mb-8">
        You can customize this anytime.
      </p>

      {loading ? (
        <div className="flex flex-1 items-center justify-center">
          <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
        </div>
      ) : templates.length === 0 ? (
        <div className="flex flex-1 items-center justify-center">
          <p className="text-sm text-muted-foreground text-center">
            No templates found for your setup.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3 flex-1 overflow-y-auto">
          {templates.map((template) => {
            const selected = selectedTemplateId === template.id
            const expanded = expandedId === template.id
            return (
              <div key={template.id}>
                <div
                  className={`flex w-full items-center gap-3 min-h-[64px] px-4 rounded-lg border transition-colors ${
                    selected
                      ? "border-primary bg-primary/5"
                      : "border-border bg-card hover:border-primary/40"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelect(template.id)}
                    className="flex flex-1 items-center gap-3 min-h-[64px] py-2"
                  >
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                        selected
                          ? "border-primary"
                          : "border-muted-foreground/40"
                      }`}
                    >
                      {selected && (
                        <span className="h-2.5 w-2.5 rounded-full bg-primary" />
                      )}
                    </span>

                    <div className="flex flex-1 flex-col items-start gap-1">
                      <span className="text-sm font-medium text-left">
                        {template.name}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground">
                          {template.items.length} items
                        </span>
                        {template.cityCode ? (
                          <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                            {template.cityCode.toUpperCase()}
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                            Universal
                          </Badge>
                        )}
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => togglePreview(template.id)}
                    className="flex items-center gap-1 text-xs text-primary min-h-[44px] px-2"
                  >
                    Preview
                    {expanded ? (
                      <ChevronUp className="h-3 w-3" />
                    ) : (
                      <ChevronDown className="h-3 w-3" />
                    )}
                  </button>
                </div>

                {expanded && (
                  <div className="mt-1 ml-8 rounded-md border border-border bg-muted/30 p-3">
                    <ul className="space-y-1">
                      {template.items.map((item, i) => (
                        <li
                          key={i}
                          className="flex items-center gap-2 text-xs text-muted-foreground"
                        >
                          <span className="h-1 w-1 rounded-full bg-muted-foreground/60 shrink-0" />
                          {item.label}
                          {item.type === "temperature" && item.unit && (
                            <span className="text-[10px] text-muted-foreground/60">
                              ({item.unit})
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      <Button
        className="w-full mt-6"
        size="lg"
        disabled={!selectedTemplateId}
        onClick={onSubmit}
      >
        Get Started
      </Button>
    </div>
  )
}
