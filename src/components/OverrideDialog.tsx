import { useState } from "react"
import { toast } from "sonner"
import { createOverride } from "@/services/overrides"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Textarea } from "@/components/ui/textarea"
import type { Credential, CredentialType } from "@/types"

const CREDENTIAL_LABELS: Record<CredentialType, string> = {
  food_handler: "Food Handler Card",
  servsafe: "ServSafe Certificate",
  business_license: "Business License",
  health_permit: "Health Permit",
  other: "Other",
}

const OVERRIDE_REASONS = [
  { value: "renewal_in_progress", label: "Renewal in progress" },
  { value: "appointment_scheduled", label: "Appointment scheduled" },
  { value: "waiting_replacement", label: "Waiting for replacement" },
  { value: "emergency_staffing", label: "Emergency staffing" },
  { value: "other", label: "Other" },
]

interface OverrideDialogProps {
  open: boolean
  onClose: () => void
  credential: Credential
  locationId: string
  userId: string
  onOverrideComplete: (overrideId: string) => void
}

export function OverrideDialog({
  open,
  onClose,
  credential,
  locationId,
  userId,
  onOverrideComplete,
}: OverrideDialogProps) {
  const [reason, setReason] = useState("")
  const [reasonDetail, setReasonDetail] = useState("")
  const [submitting, setSubmitting] = useState(false)

  const expiresAtDate = credential.expiresAt.toDate()
  const daysExpired = Math.max(
    0,
    Math.floor((new Date().getTime() - expiresAtDate.getTime()) / (1000 * 60 * 60 * 24))
  )
  const credentialLabel =
    credential.type === "other" && credential.customLabel
      ? credential.customLabel
      : CREDENTIAL_LABELS[credential.type]

  const formattedExpiry = expiresAtDate.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  })

  async function handleConfirm() {
    if (!reason) return
    setSubmitting(true)
    try {
      const overrideId = await createOverride({
        locationId,
        credentialId: credential.id,
        userId,
        approvedBy: userId,
        reason,
        reasonDetail,
        daysExpired,
        shiftId: "",
      })
      onOverrideComplete(overrideId)
    } catch {
      toast.error("Failed to create override")
    } finally {
      setSubmitting(false)
    }
  }

  function handleOpenChange(isOpen: boolean) {
    if (!isOpen) onClose()
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-sm mx-4">
        <DialogHeader>
          <DialogTitle>Override Expired Credential</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-4 py-2">
          {/* Credential info */}
          <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 flex flex-col gap-1">
            <p className="text-sm font-medium text-red-900">{credentialLabel}</p>
            <p className="text-xs text-red-700">
              Expired {formattedExpiry} &mdash; {daysExpired}{" "}
              {daysExpired === 1 ? "day" : "days"} ago
            </p>
          </div>

          {/* Reason radio group */}
          <div className="flex flex-col gap-2">
            <Label className="text-sm font-medium">Reason</Label>
            <RadioGroup value={reason} onValueChange={setReason} className="flex flex-col gap-2">
              {OVERRIDE_REASONS.map((r) => (
                <div key={r.value} className="flex items-center gap-2">
                  <RadioGroupItem value={r.value} id={`reason-${r.value}`} />
                  <Label
                    htmlFor={`reason-${r.value}`}
                    className="text-sm font-normal cursor-pointer"
                  >
                    {r.label}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </div>

          {/* Optional detail */}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="override-detail" className="text-sm font-medium">
              Additional detail (optional)
            </Label>
            <Textarea
              id="override-detail"
              placeholder="Add any additional context..."
              value={reasonDetail}
              onChange={(e) =>
                setReasonDetail(e.target.value.slice(0, 200))
              }
              rows={3}
              className="resize-none text-sm"
            />
            <p className="text-xs text-muted-foreground text-right">
              {reasonDetail.length}/200
            </p>
          </div>

          {/* Warning */}
          <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
            This override is permanent and will appear in exported binders.
          </p>
        </div>

        <DialogFooter className="flex flex-col gap-2 sm:flex-row">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={submitting}
            className="w-full sm:w-auto"
          >
            Cancel
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={!reason || submitting}
            className="w-full sm:w-auto"
          >
            {submitting ? "Saving..." : "Confirm Override"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
