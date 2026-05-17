import { useState, useEffect } from "react"
import { useParams, useNavigate } from "react-router"
import { toast } from "sonner"
import { useAuth } from "@/hooks/useAuth"
import { useLocation } from "@/hooks/useLocation"
import { getShift, deleteShift } from "@/services/shifts"
import { getLogEntries } from "@/services/logEntries"
import { LogEntryItem } from "@/components/shift/LogEntryItem"
import { requestSingleShiftPDF } from "@/lib/exportPDF"
import { cn } from "@/lib/utils"
import type { Shift, LogEntry, LogEntryType } from "@/types"

const SECTION_ORDER: LogEntryType[] = ["temperature", "checklist", "cleaning"]

const SECTION_LABELS: Record<LogEntryType, string> = {
  temperature: "Temperature Checks",
  checklist: "Prep Tasks",
  cleaning: "Cleaning",
}

function formatClosedDate(shift: Shift): string {
  if (!shift.closedAt) return ""
  return new Date(shift.closedAt.toMillis()).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  })
}

export function ShiftDetailPage() {
  const { shiftId } = useParams<{ shiftId: string }>()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { activeLocation } = useLocation()

  const [shift, setShift] = useState<Shift | null>(null)
  const [entries, setEntries] = useState<LogEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [deleting, setDeleting] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [exportState, setExportState] = useState<"idle" | "loading" | "success" | "error">("idle")
  const [exportUrl, setExportUrl] = useState<string | null>(null)
  const [exportError, setExportError] = useState<string | null>(null)

  const locationId = activeLocation?.id
  const isOwner = user?.role === "owner"

  useEffect(() => {
    if (!locationId || !shiftId) return

    async function load() {
      setLoading(true)
      setError(null)
      try {
        const [shiftData, entriesData] = await Promise.all([
          getShift(locationId!, shiftId!),
          getLogEntries(locationId!, shiftId!),
        ])
        if (!shiftData) {
          setError("Shift not found.")
        } else {
          setShift(shiftData)
          setEntries(entriesData)
        }
      } catch {
        setError("Failed to load shift. Please try again.")
      } finally {
        setLoading(false)
      }
    }

    load()
  }, [locationId, shiftId])

  async function handleExportPDF() {
    if (!locationId || !shiftId || exportState === "loading") return
    setExportState("loading")
    setExportUrl(null)
    setExportError(null)
    try {
      const { url } = await requestSingleShiftPDF(locationId, shiftId)
      setExportUrl(url)
      setExportState("success")
    } catch (err) {
      const message = err instanceof Error ? err.message : "Something went wrong"
      setExportError(message)
      setExportState("error")
    }
  }

  async function handleDelete() {
    if (!locationId || !shiftId || deleting) return
    setDeleting(true)
    try {
      await deleteShift(locationId, shiftId)
      navigate("/history", { replace: true })
    } catch {
      setDeleting(false)
      setShowDeleteConfirm(false)
      alert("Failed to delete shift. Please try again.")
    }
  }

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    )
  }

  if (error || !shift) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center px-6 text-center gap-4">
        <p className="text-sm text-muted-foreground">{error ?? "Shift not found."}</p>
        <button
          type="button"
          onClick={() => navigate("/history")}
          className="text-sm text-primary underline"
        >
          Back to History
        </button>
      </div>
    )
  }

  const summary = shift.summary
  const completed = summary?.completedItems ?? entries.filter((e) => e.completed).length
  const total = summary?.totalItems ?? entries.length
  const flagged = summary?.flaggedItems ?? entries.filter((e) => e.flagged).length
  const photos = summary?.photoCount ?? shift.photoCount ?? 0

  const grouped = SECTION_ORDER.map((type) => ({
    type,
    label: SECTION_LABELS[type],
    entries: entries.filter((e) => e.type === type),
  })).filter((g) => g.entries.length > 0)

  const closedDateStr = formatClosedDate(shift)

  return (
    <div className="flex-1 flex flex-col">
      {/* Top nav bar */}
      <div className="flex items-center gap-2 px-4 pt-4 pb-2">
        <button
          type="button"
          onClick={() => navigate("/history")}
          className="text-muted-foreground hover:text-foreground transition-colors p-1 -ml-1"
          aria-label="Back to History"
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
        <h1 className="flex-1 text-lg font-semibold text-foreground truncate">
          {shift.templateSnapshot.name}
        </h1>
        {isOwner && (
          <button
            type="button"
            onClick={() => setShowDeleteConfirm(true)}
            className="text-red-500 hover:text-red-700 transition-colors p-1 text-sm font-medium shrink-0"
            aria-label="Delete shift"
          >
            Delete
          </button>
        )}
      </div>

      {/* Closed banner */}
      {closedDateStr && (
        <div className="bg-muted px-4 py-2 text-center text-sm text-muted-foreground">
          Shift closed {closedDateStr}
        </div>
      )}

      {/* Summary stats bar */}
      <div className="flex items-center gap-4 px-4 py-3 border-b border-border bg-card">
        {/* Completed */}
        <div className="flex items-center gap-1.5">
          <svg
            className={cn("h-4 w-4", completed === total && total > 0 ? "text-green-500" : "text-muted-foreground")}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2.5}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
          <span className={cn(
            "text-sm font-medium",
            completed === total && total > 0 ? "text-green-600" : "text-foreground"
          )}>
            {completed}/{total}
          </span>
          <span className="text-xs text-muted-foreground">done</span>
        </div>

        {/* Flagged */}
        <div className="flex items-center gap-1.5">
          <svg
            className={cn("h-4 w-4", flagged > 0 ? "text-amber-500" : "text-muted-foreground")}
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path d="M3 2a1 1 0 011-1h1v18H3a1 1 0 01-1-1V2zm3 0h8.586a1 1 0 01.707 1.707L12 7l3.293 3.293a1 1 0 01-.707 1.707H6V2z" />
          </svg>
          <span className={cn(
            "text-sm font-medium",
            flagged > 0 ? "text-amber-600" : "text-muted-foreground"
          )}>
            {flagged}
          </span>
          <span className="text-xs text-muted-foreground">flagged</span>
        </div>

        {/* Photos */}
        <div className="flex items-center gap-1.5">
          <svg
            className={cn("h-4 w-4", photos > 0 ? "text-muted-foreground" : "text-muted-foreground")}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.5}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0z" />
          </svg>
          <span className={cn(
            "text-sm font-medium",
            photos > 0 ? "text-foreground" : "text-muted-foreground"
          )}>
            {photos}
          </span>
          <span className="text-xs text-muted-foreground">photos</span>
        </div>
      </div>

      {/* Export PDF */}
      <div className="px-4 py-3 border-b border-border">
        {exportState === "idle" && (
          <button
            type="button"
            onClick={handleExportPDF}
            className="w-full rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-foreground hover:bg-background transition-colors"
          >
            Export PDF
          </button>
        )}

        {exportState === "loading" && (
          <div className="flex items-center justify-center gap-2 py-2">
            <span className="animate-spin h-4 w-4 border-2 border-primary border-t-transparent rounded-full" />
            <span className="text-sm text-muted-foreground">Building your report…</span>
          </div>
        )}

        {exportState === "success" && exportUrl && (
          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium text-green-700 text-center">Your report is ready</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => window.open(exportUrl, "_blank")}
                className="flex-1 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white hover:opacity-90 transition-opacity"
              >
                Download
              </button>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(exportUrl)
                  toast.success("Link copied. Valid for 1 hour.")
                }}
                className="flex-1 rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-foreground hover:bg-background transition-colors"
              >
                Copy Link
              </button>
            </div>
          </div>
        )}

        {exportState === "error" && (
          <div className="flex flex-col gap-2">
            <p className="text-xs text-red-600 text-center">
              {exportError ?? "Something went wrong."}
            </p>
            <button
              type="button"
              onClick={() => {
                setExportState("idle")
                setExportError(null)
              }}
              className="w-full rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-foreground hover:bg-background transition-colors"
            >
              Try Again
            </button>
          </div>
        )}
      </div>

      {/* Sections */}
      <div className="flex-1 overflow-y-auto pb-8">
        {grouped.length === 0 ? (
          <div className="flex items-center justify-center py-12">
            <p className="text-sm text-muted-foreground">No log entries in this shift.</p>
          </div>
        ) : (
          grouped.map((section) => {
            const sectionCompleted = section.entries.filter((e) => e.completed).length
            const sectionTotal = section.entries.length
            const allDone = sectionCompleted === sectionTotal

            return (
              <div key={section.type}>
                {/* Section header */}
                <div className="px-4 pt-4 pb-2 flex items-center gap-2">
                  <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                    {section.label}
                  </h2>
                  <span className="text-xs text-muted-foreground">
                    ({sectionCompleted}/{sectionTotal})
                  </span>
                  {allDone && (
                    <svg
                      className="h-4 w-4 text-green-500"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2.5}
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </div>

                {/* Entries */}
                {section.entries.map((entry) => {
                  const templateItem = shift.templateSnapshot.items.find(
                    (item) => item.sortOrder === entry.sortOrder
                  )
                  return (
                    <LogEntryItem
                      key={entry.id}
                      entry={entry}
                      locationId={locationId!}
                      shiftId={shiftId!}
                      userId={user!.id}
                      readOnly={true}
                      shiftPhotoCount={shift.photoCount}
                      minValue={templateItem?.minValue}
                      maxValue={templateItem?.maxValue}
                    />
                  )
                })}
              </div>
            )
          })
        )}
      </div>

      {/* Delete confirmation dialog */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="bg-card rounded-2xl p-6 max-w-sm w-full shadow-xl">
            <h2 className="text-base font-semibold text-foreground mb-2">
              Delete this shift?
            </h2>
            <p className="text-sm text-muted-foreground mb-6">
              All log entries and photos for this shift will be permanently deleted.
              This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                disabled={deleting}
                className="flex-1 rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-foreground hover:bg-background transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="flex-1 rounded-lg bg-red-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-red-600 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {deleting ? (
                  <>
                    <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                    Deleting...
                  </>
                ) : (
                  "Delete"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
