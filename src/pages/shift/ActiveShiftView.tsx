import { useState, useEffect } from "react"
import { subscribeToLogEntries } from "@/services/logEntries"
import { LogEntryItem } from "@/components/shift/LogEntryItem"
import { CloseShiftFlow } from "@/pages/shift/CloseShiftFlow"
import { Button } from "@/components/ui/button"
import { GuidanceTip } from "@/components/ux/GuidanceTip"
import type { Shift, LogEntry, LogEntryType } from "@/types"

interface ActiveShiftViewProps {
  locationId: string
  shiftId: string
  shift: Shift
  userId: string
  readOnly?: boolean
  onCloseShift?: () => void
}

const SECTION_ORDER: LogEntryType[] = ["temperature", "checklist", "cleaning"]

const SECTION_LABELS: Record<LogEntryType, string> = {
  temperature: "Temperature Checks",
  checklist: "Prep Tasks",
  cleaning: "Cleaning",
}

function formatElapsed(openedAt: Date): string {
  const now = Date.now()
  const diff = now - openedAt.getTime()
  const totalMinutes = Math.max(0, Math.floor(diff / 60_000))
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  if (hours > 0) return `Open ${hours}h ${minutes}m`
  return `Open ${minutes}m`
}

export function ActiveShiftView({
  locationId,
  shiftId,
  shift,
  userId,
  readOnly = false,
  onCloseShift,
}: ActiveShiftViewProps) {
  const [entries, setEntries] = useState<LogEntry[]>([])
  const [elapsed, setElapsed] = useState("")
  const [showCloseFlow, setShowCloseFlow] = useState(false)

  // Subscribe to real-time log entries
  useEffect(() => {
    const unsub = subscribeToLogEntries(locationId, shiftId, (data) => {
      setEntries(data)
    })
    return unsub
  }, [locationId, shiftId])

  // Live timer
  useEffect(() => {
    if (readOnly) return
    const openedDate = shift.openedAt.toDate()
    setElapsed(formatElapsed(openedDate))
    const interval = setInterval(() => {
      setElapsed(formatElapsed(openedDate))
    }, 60_000)
    return () => clearInterval(interval)
  }, [shift.openedAt, readOnly])

  // Group entries by type
  const grouped = SECTION_ORDER.map((type) => ({
    type,
    label: SECTION_LABELS[type],
    entries: entries.filter((e) => e.type === type),
  })).filter((g) => g.entries.length > 0)

  const totalItems = entries.length
  const completedItems = entries.filter((e) => e.completed).length
  const progressPct = totalItems > 0 ? (completedItems / totalItems) * 100 : 0

  const closedDate = shift.closedAt
    ? new Date(shift.closedAt.toMillis()).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })
    : null

  return (
    <div className="flex-1 flex flex-col">
      {/* Read-only banner */}
      {readOnly && closedDate && (
        <div className="bg-muted px-4 py-2 text-center text-sm text-muted-foreground">
          Shift closed {closedDate}
        </div>
      )}

      {/* Header */}
      <div className="px-4 pt-4 pb-2">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold text-foreground">
              {shift.templateSnapshot.name}
            </h1>
            {!readOnly && (
              <p className="text-sm text-muted-foreground mt-0.5">{elapsed}</p>
            )}
          </div>
          {!readOnly && onCloseShift && (
            <Button variant="outline" size="sm" onClick={() => setShowCloseFlow(true)}>
              Close Shift
            </Button>
          )}
        </div>

        {/* Progress bar */}
        <div className="mt-3">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-muted-foreground">
              {completedItems}/{totalItems} completed
            </span>
            {completedItems === totalItems && totalItems > 0 && (
              <span className="text-xs text-green-600 font-medium">
                All done
              </span>
            )}
          </div>
          <div className="h-1 bg-muted rounded-full overflow-hidden">
            <div
              className="h-1 bg-primary rounded-full transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* UX-008: First-shift guidance tip */}
      {!readOnly && (
        <GuidanceTip id="active-shift-help">
          Tap each item to mark it complete. Add temperature readings, notes, or photos as evidence. Flagged items are highlighted for review.
        </GuidanceTip>
      )}

      {/* Sections */}
      <div className="flex-1 overflow-y-auto pb-20">
        {grouped.map((section) => {
          const sectionCompleted = section.entries.filter(
            (e) => e.completed
          ).length
          const sectionTotal = section.entries.length
          const allDone = sectionCompleted === sectionTotal

          return (
            <div key={section.type}>
              {/* Section header */}
              <div className="px-4 pt-4 pb-2 flex items-center gap-2">
                <h2 className="text-sm font-semibold text-muted-foreground">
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
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M5 13l4 4L19 7"
                    />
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
                    locationId={locationId}
                    shiftId={shiftId}
                    userId={userId}
                    readOnly={readOnly}
                    shiftPhotoCount={shift.photoCount}
                    minValue={templateItem?.minValue}
                    maxValue={templateItem?.maxValue}
                  />
                )
              })}
            </div>
          )
        })}
      </div>

      {showCloseFlow && (
        <CloseShiftFlow
          locationId={locationId}
          shiftId={shiftId}
          userId={userId}
          onClosed={onCloseShift!}
          onCancel={() => setShowCloseFlow(false)}
        />
      )}
    </div>
  )
}
