import { useState, useEffect } from "react"
import { useNavigate } from "react-router"
import { toast } from "sonner"
import { useAuth } from "@/hooks/useAuth"
import { useLocation } from "@/hooks/useLocation"
import {
  getSystemTemplatesForOnboarding,
  createTemplate,
} from "@/services/templates"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import type { Template } from "@/types"

export function SystemTemplateBrowsePage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { activeLocation, loading: locationLoading } = useLocation()

  const [templates, setTemplates] = useState<Template[]>([])
  const [loading, setLoading] = useState(true)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [copyingId, setCopyingId] = useState<string | null>(null)

  useEffect(() => {
    if (locationLoading) return
    if (!activeLocation?.id) {
      setLoading(false)
      return
    }

    async function load() {
      const systemTemplates = await getSystemTemplatesForOnboarding(
        activeLocation!.type,
        activeLocation!.cityCode
      )
      setTemplates(systemTemplates)
      setLoading(false)
    }

    load()
  }, [activeLocation, locationLoading])

  async function handleUseTemplate(template: Template) {
    if (!activeLocation?.id) return

    setCopyingId(template.id)
    try {
      const newId = await createTemplate({
        locationId: activeLocation.id,
        name: template.name,
        items: template.items,
      })
      toast.success("Template added")
      navigate(`/settings/templates/edit/${newId}`)
    } catch {
      toast.error("Failed to add template. Please try again.")
    } finally {
      setCopyingId(null)
    }
  }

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
            onClick={() => navigate("/settings/templates")}
            className="text-neutral-500 hover:text-neutral-700 transition-colors p-1 -ml-1"
            aria-label="Back to Templates"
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
          <h1 className="text-xl font-semibold text-neutral-900">City Templates</h1>
        </div>

        {/* Template list */}
        {templates.length === 0 ? (
          <div className="rounded-xl border border-neutral-200 bg-white p-4">
            <p className="text-sm text-neutral-500 text-center">
              No system templates available for your city and kitchen type.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {templates.map((template) => {
              const isExpanded = expandedId === template.id
              const isCopying = copyingId === template.id

              return (
                <div
                  key={template.id}
                  className="rounded-xl border border-neutral-200 bg-white overflow-hidden"
                >
                  {/* Template header row */}
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedId(isExpanded ? null : template.id)
                    }
                    className="flex items-center justify-between w-full px-4 py-4 hover:bg-neutral-50 active:bg-neutral-100 transition-colors text-left"
                  >
                    <div className="flex flex-col gap-1 min-w-0">
                      <span className="text-sm font-medium text-neutral-900 truncate">
                        {template.name}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-neutral-500">
                          {template.items.length}{" "}
                          {template.items.length === 1 ? "item" : "items"}
                        </span>
                        {template.cityCode ? (
                          <Badge className="bg-teal-600 text-white border-transparent hover:bg-teal-600 text-[10px] px-1.5 py-0">
                            {template.cityCode.toUpperCase()}
                          </Badge>
                        ) : (
                          <Badge className="bg-neutral-500 text-white border-transparent hover:bg-neutral-500 text-[10px] px-1.5 py-0">
                            Universal
                          </Badge>
                        )}
                      </div>
                    </div>
                    <span
                      className={`text-neutral-400 text-lg leading-none ml-3 shrink-0 transition-transform ${
                        isExpanded ? "rotate-90" : ""
                      }`}
                    >
                      ›
                    </span>
                  </button>

                  {/* Expanded preview */}
                  {isExpanded && (
                    <div className="border-t border-neutral-200 px-4 py-3 space-y-3">
                      <ul className="space-y-1.5">
                        {[...template.items]
                          .sort((a, b) => a.sortOrder - b.sortOrder)
                          .map((item, i) => (
                            <li key={i} className="flex items-start gap-2 text-sm">
                              <span className="text-neutral-400 shrink-0 mt-0.5">
                                {item.type === "temperature"
                                  ? "T"
                                  : item.type === "cleaning"
                                    ? "C"
                                    : "V"}
                              </span>
                              <span className="text-neutral-700">
                                {item.label}
                                {item.type === "temperature" &&
                                  (item.minValue != null || item.maxValue != null) && (
                                    <span className="text-neutral-400 ml-1">
                                      ({item.minValue ?? "..."}&ndash;
                                      {item.maxValue ?? "..."}
                                      &deg;{item.unit ?? "F"})
                                    </span>
                                  )}
                              </span>
                              {item.required && (
                                <span className="text-destructive text-xs shrink-0">*</span>
                              )}
                            </li>
                          ))}
                      </ul>

                      <Button
                        className="w-full"
                        onClick={() => handleUseTemplate(template)}
                        disabled={isCopying}
                      >
                        {isCopying ? "Adding..." : "Use This Template"}
                      </Button>
                    </div>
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
