import { useState, useRef, useEffect } from "react"
import {
  completeLogEntry,
  flagLogEntry,
  updateLogEntryNotes,
  updateLogEntryValue,
} from "@/services/logEntries"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import type { LogEntry } from "@/types"
import { PhotoCapture } from "./PhotoCapture"
import { PhotoThumbnail } from "./PhotoThumbnail"
import { PhotoViewer } from "./PhotoViewer"

interface LogEntryItemProps {
  entry: LogEntry
  locationId: string
  shiftId: string
  userId: string
  readOnly?: boolean
  shiftPhotoCount?: number
  minValue?: number | null
  maxValue?: number | null
}

export function LogEntryItem({
  entry,
  locationId,
  shiftId,
  userId,
  readOnly = false,
  shiftPhotoCount = 0,
  minValue,
  maxValue,
}: LogEntryItemProps) {
  const [expanded, setExpanded] = useState(false)
  const [tempValue, setTempValue] = useState(entry.value ?? "")
  const [notes, setNotes] = useState(entry.notes ?? "")
  const [saving, setSaving] = useState(false)
  const [viewerOpen, setViewerOpen] = useState(false)
  const [viewerPhotoId, setViewerPhotoId] = useState<string>("")
  const tempInputRef = useRef<HTMLInputElement>(null)

  const isTemperature = entry.type === "temperature"

  // Auto-focus temperature input when expanding a temperature entry that needs a value
  useEffect(() => {
    if (expanded && isTemperature && !entry.completed && tempInputRef.current) {
      tempInputRef.current.focus()
    }
  }, [expanded, isTemperature, entry.completed])
  const hasValue = tempValue.trim() !== ""
  const numericValue = parseFloat(tempValue)

  const isOutOfRange =
    isTemperature &&
    hasValue &&
    !isNaN(numericValue) &&
    ((minValue != null && numericValue < minValue) ||
      (maxValue != null && numericValue > maxValue))

  const isInRange =
    isTemperature &&
    hasValue &&
    !isNaN(numericValue) &&
    !isOutOfRange &&
    (minValue != null || maxValue != null)

  const canCheck = isTemperature ? hasValue && !isNaN(numericValue) : true

  async function handleCheckToggle() {
    if (readOnly || saving || !canCheck) return
    setSaving(true)
    try {
      const nowCompleted = !entry.completed
      await completeLogEntry(locationId, shiftId, entry.id, {
        completed: nowCompleted,
        completedBy: userId,
        ...(isTemperature && nowCompleted ? { value: tempValue } : {}),
      })
    } catch {
      toast.error("Failed to update item")
    } finally {
      setSaving(false)
    }
  }

  async function handleValueBlur() {
    if (readOnly) return
    if (tempValue === (entry.value ?? "")) return
    await updateLogEntryValue(locationId, shiftId, entry.id, tempValue || null)
    if (isOutOfRange) {
      await flagLogEntry(locationId, shiftId, entry.id, true)
    }
  }

  async function handleNotesBlur() {
    if (readOnly) return
    if (notes === (entry.notes ?? "")) return
    await updateLogEntryNotes(locationId, shiftId, entry.id, notes)
  }

  async function handleFlagToggle() {
    if (readOnly) return
    await flagLogEntry(locationId, shiftId, entry.id, !entry.flagged)
  }

  const rangeLabel =
    minValue != null && maxValue != null
      ? `${minValue}-${maxValue}\u00B0${entry.unit ?? "F"}`
      : minValue != null
        ? `Min ${minValue}\u00B0${entry.unit ?? "F"}`
        : maxValue != null
          ? `Max ${maxValue}\u00B0${entry.unit ?? "F"}`
          : null

  const completedTime = entry.completedAt
    ? new Date(entry.completedAt.toMillis()).toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
      })
    : null

  return (
    <div
      className={cn(
        "border-b border-border py-3 px-4",
        entry.completed && "bg-background",
        entry.flagged && "border-l-4 border-l-amber-500"
      )}
    >
      {/* Collapsed row */}
      <div
        className="flex items-start gap-3 cursor-pointer"
        onClick={() => setExpanded((v) => !v)}
      >
        {/* Checkbox */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            if (!canCheck && !readOnly) {
              // Expand row so user can enter the required value
              setExpanded(true)
            } else {
              handleCheckToggle()
            }
          }}
          disabled={readOnly || saving}
          className={cn(
            "mt-0.5 flex-shrink-0 h-6 w-6 rounded border-2 flex items-center justify-center transition-colors",
            entry.completed
              ? "bg-green-500 border-green-500"
              : canCheck
                ? "border-neutral-300 hover:border-neutral-400"
                : "border-neutral-200 hover:border-neutral-300"
          )}
          aria-label={entry.completed ? "Mark incomplete" : canCheck ? "Mark complete" : "Enter value first"}
        >
          {entry.completed && (
            <svg
              className="h-4 w-4 text-white"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={3}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M5 13l4 4L19 7"
              />
            </svg>
          )}
        </button>

        {/* Label and temperature info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            {entry.flagged && (
              <span className="text-amber-500 text-sm" aria-label="Flagged">
                <svg
                  className="h-4 w-4 inline"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path d="M3 2a1 1 0 011-1h1v18H3a1 1 0 01-1-1V2zm3 0h8.586a1 1 0 01.707 1.707L12 7l3.293 3.293a1 1 0 01-.707 1.707H6V2z" />
                </svg>
              </span>
            )}
            <span
              className={cn(
                "text-sm font-medium",
                entry.completed && "text-muted-foreground"
              )}
            >
              {entry.label}
            </span>
          </div>

          {/* Temperature inline display */}
          {isTemperature && (
            <div className="mt-1 flex items-center gap-2">
              {entry.completed && entry.value ? (
                <span className="text-sm text-foreground">
                  {entry.value}&deg;{entry.unit ?? "F"}
                </span>
              ) : null}
              {isInRange && (
                <span className="text-xs text-green-600 font-medium">
                  In range
                </span>
              )}
              {isOutOfRange && (
                <span className="text-xs text-red-600 font-medium">
                  Out of range
                </span>
              )}
              {!entry.completed && rangeLabel && !hasValue && (
                <span className="text-xs text-muted-foreground">{rangeLabel}</span>
              )}
            </div>
          )}
        </div>

        {/* Photo capture button */}
        {!readOnly && (
          <div
            className="flex-shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            <PhotoCapture
              locationId={locationId}
              shiftId={shiftId}
              entryId={entry.id}
              photoIds={entry.photoIds}
              shiftPhotoCount={shiftPhotoCount}
              onPhotoAdded={() => {}}
            />
          </div>
        )}
        {/* Expand indicator */}
        {!readOnly && (
          <svg
            className={cn(
              "h-4 w-4 flex-shrink-0 text-muted-foreground/50 transition-transform duration-200",
              expanded && "rotate-180"
            )}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
          </svg>
        )}

        {/* Read-only photo count badge */}
        {readOnly && entry.photoIds.length > 0 && (
          <div className="flex-shrink-0 flex items-center gap-1 text-muted-foreground">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0z"
              />
            </svg>
            <span className="text-xs font-medium">{entry.photoIds.length}</span>
          </div>
        )}
      </div>

      {/* Photo viewer modal */}
      <PhotoViewer
        open={viewerOpen}
        onClose={() => setViewerOpen(false)}
        locationId={locationId}
        shiftId={shiftId}
        photoIds={entry.photoIds}
        initialPhotoId={viewerPhotoId}
        entryId={entry.id}
        shiftPhotoCount={shiftPhotoCount}
        readOnly={readOnly}
        onPhotoDeleted={() => {}}
      />

      {/* Expanded view */}
      {expanded && (
        <div className="mt-3 pl-9 space-y-3">
          {/* Temperature input (only for temperature entries that aren't completed) */}
          {isTemperature && !entry.completed && !readOnly && (
            <div className="flex items-center gap-2">
              <input
                ref={tempInputRef}
                type="number"
                inputMode="decimal"
                value={tempValue}
                onChange={(e) => setTempValue(e.target.value)}
                onBlur={handleValueBlur}
                placeholder="--"
                className="w-20 rounded-md border border-neutral-300 px-2 py-1.5 text-sm text-center focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              />
              <span className="text-sm text-muted-foreground">
                &deg;{entry.unit ?? "F"}
              </span>
              {rangeLabel && (
                <span className="text-xs text-muted-foreground">{rangeLabel}</span>
              )}
            </div>
          )}

          {/* Temperature range status when expanded */}
          {isTemperature && hasValue && !entry.completed && (
            <div>
              {isInRange && (
                <span className="text-xs text-green-600 font-medium">
                  In range
                </span>
              )}
              {isOutOfRange && (
                <span className="text-xs text-red-600 font-medium">
                  Out of range
                </span>
              )}
            </div>
          )}

          {/* Notes */}
          {!readOnly ? (
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value.slice(0, 500))}
              onBlur={handleNotesBlur}
              placeholder="Add a note..."
              maxLength={500}
              rows={2}
              className="w-full rounded-md border border-border px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent resize-none"
            />
          ) : (
            notes && (
              <p className="text-sm text-muted-foreground italic">{notes}</p>
            )
          )}

          {/* Photo thumbnails */}
          {entry.photoIds.length > 0 && (
            <div className="flex gap-2 flex-wrap">
              {entry.photoIds.map((pid) => (
                <PhotoThumbnail
                  key={pid}
                  locationId={locationId}
                  shiftId={shiftId}
                  photoId={pid}
                  onTap={() => {
                    setViewerPhotoId(pid)
                    setViewerOpen(true)
                  }}
                />
              ))}
            </div>
          )}

          {/* Flag button */}
          {!readOnly && (
            <button
              type="button"
              onClick={handleFlagToggle}
              className={cn(
                "flex items-center gap-1.5 text-sm px-2 py-1 rounded-md transition-colors",
                entry.flagged
                  ? "text-amber-600 bg-amber-50 hover:bg-amber-100"
                  : "text-muted-foreground hover:bg-muted"
              )}
            >
              <svg
                className="h-4 w-4"
                fill={entry.flagged ? "currentColor" : "none"}
                viewBox="0 0 20 20"
                stroke="currentColor"
                strokeWidth={entry.flagged ? 0 : 1.5}
              >
                <path d="M3 2a1 1 0 011-1h1v18H3a1 1 0 01-1-1V2zm3 0h8.586a1 1 0 01.707 1.707L12 7l3.293 3.293a1 1 0 01-.707 1.707H6V2z" />
              </svg>
              {entry.flagged ? "Unflag" : "Flag"}
            </button>
          )}

          {/* Completion info */}
          {entry.completed && completedTime && (
            <p className="text-xs text-muted-foreground">
              Completed{entry.completedBy ? ` by ${entry.completedBy}` : ""}
              , {completedTime}
            </p>
          )}
        </div>
      )}
    </div>
  )
}
