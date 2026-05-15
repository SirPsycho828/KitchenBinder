import { useState, useEffect } from "react"
import { useNavigate, useParams } from "react-router"
import { toast } from "sonner"
import { useAuth } from "@/hooks/useAuth"
import { useLocation } from "@/hooks/useLocation"
import {
  getTemplate,
  createTemplate,
  updateTemplate,
  deactivateTemplate,
} from "@/services/templates"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { TemplateItem, LogEntryType, TemperatureUnit } from "@/types"

function makeEmptyItem(sortOrder: number): TemplateItem {
  return {
    label: "",
    type: "checklist",
    required: true,
    unit: null,
    minValue: null,
    maxValue: null,
    sortOrder,
  }
}

const TYPE_OPTIONS: { value: LogEntryType; label: string }[] = [
  { value: "checklist", label: "Checklist" },
  { value: "temperature", label: "Temperature" },
  { value: "cleaning", label: "Cleaning" },
]

const UNIT_OPTIONS: { value: TemperatureUnit; label: string }[] = [
  { value: "F", label: "F" },
  { value: "C", label: "C" },
]

export function TemplateEditPage() {
  const navigate = useNavigate()
  const { id } = useParams<{ id: string }>()
  const { user } = useAuth()
  const { activeLocation } = useLocation()

  const isNew = !id

  const [name, setName] = useState("")
  const [items, setItems] = useState<TemplateItem[]>([makeEmptyItem(0)])
  const [loading, setLoading] = useState(!isNew)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (isNew || !id) return
    getTemplate(id).then((template) => {
      if (template) {
        setName(template.name)
        const sorted = [...template.items].sort((a, b) => a.sortOrder - b.sortOrder)
        setItems(sorted.length > 0 ? sorted : [makeEmptyItem(0)])
      }
      setLoading(false)
    })
  }, [id, isNew])

  // ── Item manipulation ──────────────────────────────────────────────────────

  function updateItem(index: number, updates: Partial<TemplateItem>) {
    setItems((prev) =>
      prev.map((item, i) => {
        if (i !== index) return item
        const updated = { ...item, ...updates }
        // When switching away from temperature, clear unit/min/max
        if (updates.type && updates.type !== "temperature") {
          updated.unit = null
          updated.minValue = null
          updated.maxValue = null
        }
        // When switching to temperature, set default unit
        if (updates.type === "temperature" && !item.unit) {
          updated.unit = "F"
        }
        return updated
      })
    )
  }

  function addItem() {
    if (items.length >= 50) {
      toast.error("Maximum 50 items per template")
      return
    }
    setItems((prev) => [...prev, makeEmptyItem(prev.length)])
  }

  function removeItem(index: number) {
    if (items.length <= 1) return
    setItems((prev) => prev.filter((_, i) => i !== index))
  }

  function moveItem(index: number, direction: "up" | "down") {
    const target = direction === "up" ? index - 1 : index + 1
    if (target < 0 || target >= items.length) return
    setItems((prev) => {
      const next = [...prev]
      const temp = next[index]
      next[index] = next[target]
      next[target] = temp
      return next
    })
  }

  // ── Save ────────────────────────────────────────────────────────────────────

  async function handleSave() {
    const trimmedName = name.trim()
    if (!trimmedName) {
      toast.error("Template name is required")
      return
    }
    if (items.length === 0) {
      toast.error("Add at least one item")
      return
    }
    const emptyLabel = items.find((item) => !item.label.trim())
    if (emptyLabel) {
      toast.error("Every item needs a label")
      return
    }

    // Recompute sortOrder
    const finalItems = items.map((item, i) => ({
      ...item,
      label: item.label.trim(),
      sortOrder: i,
    }))

    setSaving(true)
    try {
      if (isNew) {
        if (!activeLocation?.id) return
        const newId = await createTemplate({
          locationId: activeLocation.id,
          name: trimmedName,
          items: finalItems,
        })
        toast.success("Saved")
        navigate(`/settings/templates/edit/${newId}`, { replace: true })
      } else {
        await updateTemplate(id!, { name: trimmedName, items: finalItems })
        toast.success("Saved")
        navigate("/settings/templates")
      }
    } catch {
      toast.error("Failed to save. Please try again.")
    } finally {
      setSaving(false)
    }
  }

  // ── Deactivate ──────────────────────────────────────────────────────────────

  async function handleDeactivate() {
    const confirmed = window.confirm(
      "Deactivate this template?\n\nIt will no longer appear when opening shifts. Existing shifts using this template are not affected."
    )
    if (!confirmed) return

    try {
      await deactivateTemplate(id!)
      toast.success("Template deactivated")
      navigate("/settings/templates")
    } catch {
      toast.error("Failed to deactivate. Please try again.")
    }
  }

  // ── Render ──────────────────────────────────────────────────────────────────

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
        {/* Header with back + save */}
        <div className="flex items-center justify-between">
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
            <h1 className="text-xl font-semibold text-neutral-900">
              {isNew ? "New Template" : "Edit Template"}
            </h1>
          </div>
          <Button size="sm" onClick={handleSave} disabled={saving}>
            {saving ? "Saving..." : "Save"}
          </Button>
        </div>

        {/* Template name */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="template-name" className="text-sm font-medium">
            Template name <span className="text-destructive">*</span>
          </label>
          <Input
            id="template-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Morning Opening Checklist"
            maxLength={80}
          />
        </div>

        {/* Items list */}
        <section>
          <h2 className="text-xs font-semibold text-neutral-500 uppercase tracking-wide mb-2">
            Items ({items.length})
          </h2>
          <div className="space-y-3">
            {items.map((item, index) => (
              <div
                key={index}
                className="rounded-xl border border-neutral-200 bg-white p-4 space-y-3"
              >
                {/* Item header: reorder + label + delete */}
                <div className="flex items-start gap-2">
                  {/* Reorder buttons */}
                  <div className="flex flex-col gap-0.5 shrink-0 pt-1">
                    <button
                      type="button"
                      onClick={() => moveItem(index, "up")}
                      disabled={index === 0}
                      className="text-neutral-400 hover:text-neutral-700 disabled:opacity-30 transition-colors text-xs leading-none"
                      aria-label="Move up"
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M18 15l-6-6-6 6" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      onClick={() => moveItem(index, "down")}
                      disabled={index === items.length - 1}
                      className="text-neutral-400 hover:text-neutral-700 disabled:opacity-30 transition-colors text-xs leading-none"
                      aria-label="Move down"
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M6 9l6 6 6-6" />
                      </svg>
                    </button>
                  </div>

                  {/* Label input */}
                  <div className="flex-1 min-w-0">
                    <Input
                      value={item.label}
                      onChange={(e) => updateItem(index, { label: e.target.value })}
                      placeholder="Item label"
                      maxLength={120}
                    />
                  </div>

                  {/* Delete button */}
                  <button
                    type="button"
                    onClick={() => removeItem(index)}
                    disabled={items.length <= 1}
                    className="text-neutral-400 hover:text-red-500 disabled:opacity-30 transition-colors shrink-0 pt-2"
                    aria-label="Remove item"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                  </button>
                </div>

                {/* Type segmented control */}
                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-neutral-600">Type</span>
                  <div className="flex rounded-md overflow-hidden border border-neutral-200">
                    {TYPE_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => updateItem(index, { type: opt.value })}
                        className={`flex-1 px-3 py-1.5 text-xs font-medium transition-colors ${
                          item.type === opt.value
                            ? "bg-primary text-white"
                            : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Required toggle */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => updateItem(index, { required: !item.required })}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors ${
                      item.required ? "bg-primary" : "bg-neutral-200"
                    }`}
                    role="switch"
                    aria-checked={item.required}
                    aria-label="Required"
                  >
                    <span
                      className={`pointer-events-none block h-4 w-4 rounded-full bg-white shadow-sm ring-0 transition-transform ${
                        item.required ? "translate-x-4" : "translate-x-0"
                      }`}
                    />
                  </button>
                  <span className="text-xs text-neutral-600">Required</span>
                </div>

                {/* Temperature-specific fields */}
                {item.type === "temperature" && (
                  <div className="space-y-3 pt-1 border-t border-neutral-100">
                    {/* Unit selector */}
                    <div className="flex flex-col gap-1.5 pt-3">
                      <span className="text-xs font-medium text-neutral-600">Unit</span>
                      <div className="flex rounded-md overflow-hidden border border-neutral-200 w-fit">
                        {UNIT_OPTIONS.map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => updateItem(index, { unit: opt.value })}
                            className={`px-4 py-1.5 text-xs font-medium transition-colors ${
                              item.unit === opt.value
                                ? "bg-primary text-white"
                                : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200"
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Min/Max */}
                    <div className="flex gap-3">
                      <div className="flex flex-col gap-1.5 flex-1">
                        <label className="text-xs font-medium text-neutral-600">
                          Min
                        </label>
                        <Input
                          type="number"
                          value={item.minValue ?? ""}
                          onChange={(e) =>
                            updateItem(index, {
                              minValue: e.target.value ? Number(e.target.value) : null,
                            })
                          }
                          placeholder="Optional"
                        />
                      </div>
                      <div className="flex flex-col gap-1.5 flex-1">
                        <label className="text-xs font-medium text-neutral-600">
                          Max
                        </label>
                        <Input
                          type="number"
                          value={item.maxValue ?? ""}
                          onChange={(e) =>
                            updateItem(index, {
                              maxValue: e.target.value ? Number(e.target.value) : null,
                            })
                          }
                          placeholder="Optional"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Add Item button */}
          <Button
            variant="outline"
            className="w-full mt-3"
            onClick={addItem}
            disabled={items.length >= 50}
          >
            + Add Item
          </Button>
        </section>

        {/* Deactivate button (existing templates only) */}
        {!isNew && (
          <div className="pt-4 border-t border-neutral-200">
            <Button
              variant="destructive"
              className="w-full"
              onClick={handleDeactivate}
            >
              Deactivate Template
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
