import { useState } from "react"
import { toast } from "sonner"
import { requestDateRangePDF } from "@/lib/exportPDF"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"

interface ExportBinderDialogProps {
  open: boolean
  onClose: () => void
  locationId: string
}

function toDateString(date: Date): string {
  return date.toISOString().slice(0, 10)
}

function getDefaultDates() {
  const today = new Date()
  const thirtyDaysAgo = new Date(today)
  thirtyDaysAgo.setDate(today.getDate() - 30)
  return {
    start: toDateString(thirtyDaysAgo),
    end: toDateString(today),
  }
}

type ExportState = "idle" | "loading" | "success" | "error"

export function ExportBinderDialog({ open, onClose, locationId }: ExportBinderDialogProps) {
  const defaults = getDefaultDates()
  const [startDate, setStartDate] = useState(defaults.start)
  const [endDate, setEndDate] = useState(defaults.end)
  const [exportState, setExportState] = useState<ExportState>("idle")
  const [exportUrl, setExportUrl] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [validationError, setValidationError] = useState<string | null>(null)

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      handleClose()
    }
  }

  function handleClose() {
    const d = getDefaultDates()
    setStartDate(d.start)
    setEndDate(d.end)
    setExportState("idle")
    setExportUrl(null)
    setErrorMessage(null)
    setValidationError(null)
    onClose()
  }

  function validate(): boolean {
    const start = new Date(startDate)
    const end = new Date(endDate)

    if (end < start) {
      setValidationError("End date must be after start date")
      return false
    }

    const diffMs = end.getTime() - start.getTime()
    const diffDays = diffMs / (1000 * 60 * 60 * 24)
    if (diffDays > 90) {
      setValidationError("Maximum range is 90 days")
      return false
    }

    setValidationError(null)
    return true
  }

  async function handleGenerate() {
    if (!validate()) return

    setExportState("loading")
    setErrorMessage(null)
    setExportUrl(null)

    try {
      const { url } = await requestDateRangePDF(locationId, startDate, endDate)
      setExportUrl(url)
      setExportState("success")
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Something went wrong"
      setErrorMessage(message)
      setExportState("error")
    }
  }

  function handleDownload() {
    if (exportUrl) {
      window.open(exportUrl, "_blank")
    }
  }

  async function handleCopyLink() {
    if (exportUrl) {
      await navigator.clipboard.writeText(exportUrl)
      toast.success("Link copied. Valid for 1 hour.")
    }
  }

  function handleTryAgain() {
    setExportState("idle")
    setErrorMessage(null)
    setExportUrl(null)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Export Compliance Binder</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          {exportState === "idle" && (
            <>
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="binder-start-date"
                    className="text-sm font-medium text-neutral-700"
                  >
                    Start Date
                  </label>
                  <input
                    id="binder-start-date"
                    type="date"
                    value={startDate}
                    onChange={(e) => {
                      setStartDate(e.target.value)
                      setValidationError(null)
                    }}
                    className="w-full rounded-md border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="binder-end-date"
                    className="text-sm font-medium text-neutral-700"
                  >
                    End Date
                  </label>
                  <input
                    id="binder-end-date"
                    type="date"
                    value={endDate}
                    onChange={(e) => {
                      setEndDate(e.target.value)
                      setValidationError(null)
                    }}
                    className="w-full rounded-md border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
                  />
                </div>

                {validationError && (
                  <p className="text-xs text-destructive">{validationError}</p>
                )}
              </div>

              <div className="flex gap-2 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={handleClose}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  className="flex-1"
                  onClick={handleGenerate}
                >
                  Generate
                </Button>
              </div>
            </>
          )}

          {exportState === "loading" && (
            <div className="flex flex-col items-center justify-center gap-3 py-6">
              <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
              <p className="text-sm text-neutral-600 text-center">
                Building your binder… This may take a minute.
              </p>
            </div>
          )}

          {exportState === "success" && exportUrl && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2 rounded-lg bg-green-50 border border-green-200 px-4 py-3">
                <svg
                  className="h-4 w-4 text-green-600 shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2.5}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
                <p className="text-sm font-medium text-green-700">Your binder is ready</p>
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  className="flex-1"
                  onClick={handleDownload}
                >
                  Download
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={handleCopyLink}
                >
                  Copy Link
                </Button>
              </div>
              <Button
                type="button"
                variant="ghost"
                className="w-full"
                onClick={handleClose}
              >
                Close
              </Button>
            </div>
          )}

          {exportState === "error" && (
            <div className="flex flex-col gap-3">
              <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3">
                <p className="text-sm text-red-700">
                  {errorMessage ?? "Something went wrong. Please try again."}
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={handleClose}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  className="flex-1"
                  onClick={handleTryAgain}
                >
                  Try Again
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
