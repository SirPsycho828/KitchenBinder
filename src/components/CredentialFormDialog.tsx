import { useState, useRef, useEffect } from "react"
import { toast } from "sonner"
import {
  createCredential,
  updateCredential,
  deleteCredential,
} from "@/services/credentials"
import {
  compressImage,
  uploadCredentialPhoto,
  deleteCredentialPhoto,
} from "@/lib/photo"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { Credential, CredentialType } from "@/types"

const CREDENTIAL_TYPE_OPTIONS: { value: CredentialType; label: string }[] = [
  { value: "food_handler", label: "Food Handler Card" },
  { value: "servsafe", label: "ServSafe Certificate" },
  { value: "business_license", label: "Business License" },
  { value: "health_permit", label: "Health Permit" },
  { value: "other", label: "Other" },
]

function toInputDate(ts: { toDate: () => Date } | null | undefined): string {
  if (!ts) return ""
  const d = ts.toDate()
  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, "0")
  const dd = String(d.getDate()).padStart(2, "0")
  return `${yyyy}-${mm}-${dd}`
}

function todayInputDate(): string {
  const d = new Date()
  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, "0")
  const dd = String(d.getDate()).padStart(2, "0")
  return `${yyyy}-${mm}-${dd}`
}

export interface CredentialFormDialogProps {
  open: boolean
  onClose: () => void
  onSaved: () => void
  locationId: string
  targetUserId: string
  existingCredential?: Credential
}

export function CredentialFormDialog({
  open,
  onClose,
  onSaved,
  locationId,
  targetUserId,
  existingCredential,
}: CredentialFormDialogProps) {
  const isEditMode = !!existingCredential

  // Form state
  const [type, setType] = useState<CredentialType>(
    existingCredential?.type ?? "food_handler"
  )
  const [customLabel, setCustomLabel] = useState(
    existingCredential?.customLabel ?? ""
  )
  const [issuedDate, setIssuedDate] = useState(
    toInputDate(existingCredential?.issuedAt)
  )
  const [expiresDate, setExpiresDate] = useState(
    toInputDate(existingCredential?.expiresAt)
  )

  // Photo state
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string | null>(
    existingCredential?.photoPath || null
  )
  const fileInputRef = useRef<HTMLInputElement>(null)

  // UI state
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [deleting, setDeleting] = useState(false)

  // Reset form when dialog opens/closes or credential changes
  useEffect(() => {
    if (open) {
      setType(existingCredential?.type ?? "food_handler")
      setCustomLabel(existingCredential?.customLabel ?? "")
      setIssuedDate(toInputDate(existingCredential?.issuedAt))
      setExpiresDate(toInputDate(existingCredential?.expiresAt))
      setPhotoFile(null)
      setPhotoPreview(existingCredential?.photoPath || null)
      setErrors({})
    }
  }, [open, existingCredential])

  function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setPhotoFile(file)
    const url = URL.createObjectURL(file)
    setPhotoPreview(url)
  }

  function validate(): boolean {
    const newErrors: Record<string, string> = {}
    const today = todayInputDate()

    if (!type) {
      newErrors.type = "Type is required"
    }

    if (type === "other") {
      const trimmed = customLabel.trim()
      if (!trimmed) {
        newErrors.customLabel = "Label is required for Other type"
      } else if (trimmed.length > 80) {
        newErrors.customLabel = "Max 80 characters"
      }
    }

    if (issuedDate && issuedDate >= today) {
      newErrors.issuedDate = "Issued date must be in the past"
    }

    if (!expiresDate) {
      newErrors.expiresDate = "Expiration date is required"
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!validate()) return

    setSubmitting(true)
    try {
      const issuedAt = issuedDate ? new Date(issuedDate + "T00:00:00") : null
      const expiresAt = new Date(expiresDate + "T00:00:00")
      const labelValue = type === "other" ? customLabel.trim() : ""

      if (!isEditMode) {
        // Create new credential
        const credentialId = await createCredential({
          userId: targetUserId,
          locationId,
          type,
          customLabel: labelValue,
          issuedAt,
          expiresAt,
          photoPath: "",
        })

        // Upload photo if selected
        if (photoFile) {
          const blob = await compressImage(photoFile)
          const photoPath = await uploadCredentialPhoto(locationId, credentialId, blob)
          await updateCredential(credentialId, { photoPath })
        }

        toast.success("Credential added")
      } else {
        // Edit existing credential
        const updates: Parameters<typeof updateCredential>[1] & { issuedAt?: Date | null; customLabel?: string } = {}

        if (type !== existingCredential.type) updates.type = type
        if (labelValue !== existingCredential.customLabel) updates.customLabel = labelValue

        const newExpiresAt = expiresAt
        const existingExpires = existingCredential.expiresAt.toDate()
        if (newExpiresAt.getTime() !== existingExpires.getTime()) {
          updates.expiresAt = newExpiresAt as unknown as Credential["expiresAt"]
        }

        if (photoFile) {
          const blob = await compressImage(photoFile)
          const photoPath = await uploadCredentialPhoto(
            locationId,
            existingCredential.id,
            blob
          )
          updates.photoPath = photoPath
        }

        if (Object.keys(updates).length > 0) {
          await updateCredential(existingCredential.id, updates)
        }

        toast.success("Credential updated")
      }

      onSaved()
      onClose()
    } catch (err) {
      console.error(err)
      toast.error("Failed to save credential. Please try again.")
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete() {
    if (!existingCredential) return
    setDeleting(true)
    try {
      await deleteCredential(existingCredential.id)
      if (existingCredential.photoPath) {
        try {
          await deleteCredentialPhoto(locationId, existingCredential.id)
        } catch {
          // Non-fatal: photo may already be gone
        }
      }
      toast.success("Credential deleted")
      setShowDeleteConfirm(false)
      onSaved()
      onClose()
    } catch (err) {
      console.error(err)
      toast.error("Failed to delete credential. Please try again.")
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      <Dialog open={open} onOpenChange={(o) => { if (!o) onClose() }}>
        <DialogContent className="sm:max-w-md max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {isEditMode ? "Edit Credential" : "Add Credential"}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-4 pt-2">
            {/* Type */}
            <div className="space-y-1.5">
              <label htmlFor="cred-type" className="text-sm font-medium text-neutral-700">
                Type <span className="text-destructive">*</span>
              </label>
              <select
                id="cred-type"
                value={type}
                onChange={(e) => setType(e.target.value as CredentialType)}
                disabled={submitting}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {CREDENTIAL_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              {errors.type && (
                <p className="text-xs text-destructive">{errors.type}</p>
              )}
            </div>

            {/* Custom label — only when type is "other" */}
            {type === "other" && (
              <div className="space-y-1.5">
                <label htmlFor="cred-custom-label" className="text-sm font-medium text-neutral-700">
                  Label <span className="text-destructive">*</span>
                </label>
                <Input
                  id="cred-custom-label"
                  type="text"
                  value={customLabel}
                  onChange={(e) => setCustomLabel(e.target.value.slice(0, 80))}
                  placeholder="e.g. Allergen Awareness Certificate"
                  maxLength={80}
                  disabled={submitting}
                  autoComplete="off"
                />
                {errors.customLabel && (
                  <p className="text-xs text-destructive">{errors.customLabel}</p>
                )}
              </div>
            )}

            {/* Issued date */}
            <div className="space-y-1.5">
              <label htmlFor="cred-issued" className="text-sm font-medium text-neutral-700">
                Issued Date <span className="text-neutral-400 text-xs font-normal">(optional)</span>
              </label>
              <input
                id="cred-issued"
                type="date"
                value={issuedDate}
                onChange={(e) => setIssuedDate(e.target.value)}
                disabled={submitting}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              />
              {errors.issuedDate && (
                <p className="text-xs text-destructive">{errors.issuedDate}</p>
              )}
            </div>

            {/* Expiration date */}
            <div className="space-y-1.5">
              <label htmlFor="cred-expires" className="text-sm font-medium text-neutral-700">
                Expiration Date <span className="text-destructive">*</span>
              </label>
              <input
                id="cred-expires"
                type="date"
                value={expiresDate}
                onChange={(e) => setExpiresDate(e.target.value)}
                disabled={submitting}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              />
              {errors.expiresDate && (
                <p className="text-xs text-destructive">{errors.expiresDate}</p>
              )}
            </div>

            {/* Certificate photo */}
            <div className="space-y-1.5">
              <p className="text-sm font-medium text-neutral-700">Certificate Photo</p>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handlePhotoChange}
                className="hidden"
                disabled={submitting}
              />
              {photoPreview ? (
                <div className="flex items-center gap-3">
                  <img
                    src={photoPreview}
                    alt="Certificate preview"
                    className="h-20 w-20 rounded-lg object-cover border border-neutral-200"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={submitting}
                    className="text-sm text-teal-600 hover:text-teal-700 font-medium transition-colors disabled:opacity-50"
                  >
                    Change photo
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={submitting}
                  className="w-full rounded-xl border border-dashed border-neutral-300 py-3 text-sm font-medium text-teal-600 hover:border-teal-400 hover:bg-teal-50/50 transition-colors disabled:opacity-50"
                >
                  + Add Photo
                </button>
              )}
            </div>

            <DialogFooter className="pt-2 gap-2 flex-col sm:flex-row">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                disabled={submitting}
                className="w-full sm:w-auto"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto"
              >
                {submitting ? "Saving…" : isEditMode ? "Save Changes" : "Add Credential"}
              </Button>
            </DialogFooter>

            {/* Delete — edit mode only */}
            {isEditMode && (
              <div className="pt-2 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(true)}
                  disabled={submitting}
                  className="w-full text-sm text-red-500 hover:text-red-600 font-medium py-2 transition-colors disabled:opacity-50"
                >
                  Delete this credential
                </button>
              </div>
            )}
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete credential?</AlertDialogTitle>
            <AlertDialogDescription>
              The record will be removed. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="bg-red-600 hover:bg-red-700 focus:ring-red-600"
            >
              {deleting ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
