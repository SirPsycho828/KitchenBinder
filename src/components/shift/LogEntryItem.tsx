import { useState } from "react"
import {
  completeLogEntry,
  flagLogEntry,
  updateLogEntryNotes,
  updateLogEntryValue,
} from "@/services/logEntries"
import { cn } from "@/lib/utils"
import type { LogEntry } from "@/types"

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
  minValue,
  maxValue,
}: LogEntryItemProps) {
  const [expanded, setExpanded] = useState(false)
  const [tempValue, setTempValue] = useState(entry.value ?? "")
  const [notes, setNotes] = useState(entry.notes ?? "")
  const [saving, setSaving] = useState(false)

  const isTemperature = entry.type === "temperature"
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
        "border-b border-neutral-100 py-3 px-4",
        entry.completed && "bg-neutral-50",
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
            handleCheckToggle()
          }}
          disabled={readOnly || !canCheck || saving}
          className={cn(
            "mt-0.5 flex-shrink-0 h-6 w-6 rounded border-2 flex items-center justify-center transition-colors",
            entry.completed
              ? "bg-green-500 border-green-500"
              : canCheck
                ? "border-neutral-300 hover:border-neutral-400"
                : "border-neutral-200 cursor-not-allowed"
          )}
          aria-label={entry.completed ? "Mark incomplete" : "Mark complete"}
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
                entry.completed && "text-neutral-500"
              )}
            >
              {entry.label}
            </span>
          </div>

          {/* Temperature inline display */}
          {isTemperature && (
            <div className="mt-1 flex items-center gap-2">
              {entry.completed && entry.value ? (
                <span className="text-sm text-neutral-700">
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
                <span className="text-xs text-neutral-400">{rangeLabel}</span>
              )}
            </div>
          )}
        </div>

        {/* Photo count badge */}
        <div className="flex-shrink-0 flex items-center gap-1 text-neutral-400">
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
          {entry.photoIds.length > 0 && (
            <span className="text-xs font-medium">{entry.photoIds.length}</span>
          )}
        </div>
      </div>

      {/* Expanded view */}
      {expanded && (
        <div className="mt-3 pl-9 space-y-3">
          {/* Temperature input (only for temperature entries that aren't completed) */}
          {isTemperature && !entry.completed && !readOnly && (
            <div className="flex items-center gap-2">
              <input
                type="number"
                inputMode="decimal"
                value={tempValue}
                onChange={(e) => setTempValue(e.target.value)}
                onBlur={handleValueBlur}
                placeholder="--"
                className="w-20 rounded-md border border-neutral-300 px-2 py-1.5 text-sm text-center focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              />
              <span className="text-sm text-neutral-500">
                &deg;{entry.unit ?? "F"}
              </span>
              {rangeLabel && (
                <span className="text-xs text-neutral-400">{rangeLabel}</span>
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
              className="w-full rounded-md border border-neutral-200 px-3 py-2 text-sm placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent resize-none"
            />
          ) : (
            notes && (
              <p className="text-sm text-neutral-600 italic">{notes}</p>
            )
          )}

          {/* Photo thumbnails (placeholder) */}
          {entry.photoIds.length > 0 && (
            <div className="flex gap-2">
              <span className="text-xs text-neutral-500 self-center">
                Photos:
              </span>
              {entry.photoIds.map((pid) => (
                <div
                  key={pid}
                  className="h-12 w-12 rounded bg-neutral-200 flex items-center justify-center"
                >
                  <svg
                    className="h-5 w-5 text-neutral-400"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={1.5}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.41a2.25 2.25 0 013.182 0l2.909 2.91M3.75 21h16.5a2.25 2.25 0 002.25-2.25V5.25A2.25 2.25 0 0020.25 3H3.75A2.25 2.25 0 001.5 5.25v13.5A2.25 2.25 0 003.75 21z"
                    />
                  </svg>
                </div>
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
                  : "text-neutral-500 hover:bg-neutral-100"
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
            <p className="text-xs text-neutral-400">
              Completed{entry.completedBy ? ` by ${entry.completedBy}` : ""}
              , {completedTime}
            </p>
          )}
        </div>
      )}
    </div>
  )
}
