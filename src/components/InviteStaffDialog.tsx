import { useState } from "react"
import { toast } from "sonner"
import { createInvite } from "@/services/staffInvites"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

interface InviteStaffDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  locationId: string
  userId: string
  onInviteSent: () => void
  existingPhones: string[]
}

export function InviteStaffDialog({
  open,
  onOpenChange,
  locationId,
  userId,
  onInviteSent,
  existingPhones,
}: InviteStaffDialogProps) {
  const [name, setName] = useState("")
  const [phone, setPhone] = useState("")
  const [nameError, setNameError] = useState("")
  const [phoneError, setPhoneError] = useState("")
  const [submitting, setSubmitting] = useState(false)

  function resetForm() {
    setName("")
    setPhone("")
    setNameError("")
    setPhoneError("")
  }

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) resetForm()
    onOpenChange(nextOpen)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    let valid = true

    const trimmedName = name.trim()
    if (!trimmedName) {
      setNameError("Name is required")
      valid = false
    } else if (trimmedName.length > 60) {
      setNameError("Max 60 characters")
      valid = false
    } else {
      setNameError("")
    }

    const digits = phone.replace(/\D/g, "")
    if (!digits || digits.length !== 10) {
      setPhoneError("Enter a valid 10-digit US phone number")
      valid = false
    } else {
      setPhoneError("")
    }

    if (!valid) return

    const e164 = `+1${digits}`

    if (existingPhones.includes(e164)) {
      setPhoneError("This phone number is already on your team or has a pending invite")
      return
    }

    setSubmitting(true)
    try {
      await createInvite({
        phone: e164,
        locationId,
        invitedBy: userId,
        displayName: trimmedName,
      })
      toast.success(`Invite sent for ${trimmedName}`)
      onInviteSent()
      handleOpenChange(false)
    } catch {
      toast.error("Failed to send invite. Please try again.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Invite Staff Member</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          {/* Name field */}
          <div className="space-y-1.5">
            <label htmlFor="invite-name" className="text-sm font-medium text-foreground">
              Name <span className="text-destructive">*</span>
            </label>
            <Input
              id="invite-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value.slice(0, 60))}
              placeholder="Staff member's name"
              maxLength={60}
              disabled={submitting}
              autoComplete="off"
            />
            {nameError && (
              <p className="text-xs text-destructive">{nameError}</p>
            )}
          </div>

          {/* Phone field */}
          <div className="space-y-1.5">
            <label htmlFor="invite-phone" className="text-sm font-medium text-foreground">
              Phone <span className="text-destructive">*</span>
            </label>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground font-medium shrink-0">+1</span>
              <Input
                id="invite-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="(555) 867-5309"
                disabled={submitting}
                autoComplete="tel"
                inputMode="numeric"
              />
            </div>
            {phoneError && (
              <p className="text-xs text-destructive">{phoneError}</p>
            )}
          </div>

          <DialogFooter className="pt-2 gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Sending…" : "Send Invite"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
