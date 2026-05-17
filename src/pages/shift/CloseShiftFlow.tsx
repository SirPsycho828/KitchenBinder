import { useState, useEffect } from "react"
import { toast } from "sonner"
import { getLogEntries } from "@/services/logEntries"
import { closeShift } from "@/services/shifts"
import {
  shouldShowNotificationPrompt,
  requestNotificationPermission,
  dismissNotificationPrompt,
} from "@/lib/notifications"
import { Button } from "@/components/ui/button"
import type { LogEntry, ShiftSummary } from "@/types"

interface CloseShiftFlowProps {
  locationId: string
  shiftId: string
  userId: string
  onClosed: () => void
  onCancel: () => void
}

type Step = "loading" | "warning" | "confirm" | "closing"

export function CloseShiftFlow({
  locationId,
  shiftId,
  userId,
  onClosed,
  onCancel,
}: CloseShiftFlowProps) {
  const [step, setStep] = useState<Step>("loading")
  const [entries, setEntries] = useState<LogEntry[]>([])

  useEffect(() => {
    getLogEntries(locationId, shiftId).then((data) => {
      setEntries(data)
      const incomplete = data.filter((e) => !e.completed)
      if (incomplete.length > 0) {
        setStep("warning")
      } else {
        setStep("confirm")
      }
    })
  }, [locationId, shiftId])

  const totalItems = entries.length
  const completedItems = entries.filter((e) => e.completed).length
  const flaggedItems = entries.filter((e) => e.flagged).length
  const photoCount = entries.reduce((sum, e) => sum + e.photoIds.length, 0)
  const incompleteEntries = entries.filter((e) => !e.completed)

  async function handleCloseShift() {
    setStep("closing")
    const summary: ShiftSummary = {
      totalItems,
      completedItems,
      flaggedItems,
      photoCount,
    }
    try {
      await closeShift(locationId, shiftId, userId, summary)
      toast.success("Shift closed")

      // Prompt for push notifications after first shift close
      if (shouldShowNotificationPrompt()) {
        toast("Get alerts for expiring credentials and shift updates?", {
          action: {
            label: "Enable",
            onClick: () => requestNotificationPermission(userId),
          },
          cancel: {
            label: "Not now",
            onClick: dismissNotificationPrompt,
          },
          duration: 10000,
        })
      }

      onClosed()
    } catch {
      toast.error("Failed to close shift")
      setStep("confirm")
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-card rounded-[6px] max-w-sm w-full p-6 space-y-4">
        {step === "loading" && (
          <div className="text-center text-muted-foreground py-4 text-sm">
            Loading shift data...
          </div>
        )}

        {step === "warning" && (
          <>
            <h2 className="text-base font-semibold text-foreground">
              Incomplete items
            </h2>
            <p className="text-sm text-muted-foreground">
              {incompleteEntries.length} item
              {incompleteEntries.length !== 1 ? "s" : ""} not completed:
            </p>
            <ul className="space-y-1">
              {incompleteEntries.slice(0, 5).map((e) => (
                <li
                  key={e.id}
                  className="text-sm text-foreground flex items-start gap-1"
                >
                  <span className="mt-0.5 shrink-0">•</span>
                  <span>{e.label}</span>
                </li>
              ))}
              {incompleteEntries.length > 5 && (
                <li className="text-sm text-muted-foreground pl-3">
                  and {incompleteEntries.length - 5} more
                </li>
              )}
            </ul>
            <div className="flex gap-3 pt-2">
              <Button
                variant="outline"
                className="flex-1"
                onClick={onCancel}
              >
                Go Back
              </Button>
              <Button
                variant="destructive"
                className="flex-1"
                onClick={() => setStep("confirm")}
              >
                Close Anyway
              </Button>
            </div>
          </>
        )}

        {(step === "confirm" || step === "closing") && (
          <>
            <h2 className="text-base font-semibold text-foreground">
              Close this shift?
            </h2>
            <div className="space-y-1.5 text-sm text-muted-foreground">
              <p>
                <span className="font-medium text-foreground">
                  {completedItems} of {totalItems}
                </span>{" "}
                items completed
              </p>
              <p>
                <span className="font-medium text-foreground">
                  {photoCount}
                </span>{" "}
                photo{photoCount !== 1 ? "s" : ""} attached
              </p>
              {flaggedItems > 0 && (
                <p>
                  <span className="font-medium text-amber-600">
                    {flaggedItems}
                  </span>{" "}
                  item{flaggedItems !== 1 ? "s" : ""} flagged
                </p>
              )}
            </div>
            <div className="flex gap-3 pt-2">
              <Button
                variant="outline"
                className="flex-1"
                onClick={onCancel}
                disabled={step === "closing"}
              >
                Cancel
              </Button>
              <Button
                className="flex-1"
                onClick={handleCloseShift}
                disabled={step === "closing"}
              >
                {step === "closing" ? "Closing..." : "Close Shift"}
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
