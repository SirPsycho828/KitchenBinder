import { useState } from "react"
import { Link } from "react-router"
import { toast } from "sonner"
import { useAuth } from "@/hooks/useAuth"
import { updateUser, removeUserFromLocation } from "@/services/users"
import { useLocation } from "@/hooks/useLocation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

function formatPhone(raw: string): string {
  // raw is E.164 e.g. +12135551234 or just digits
  const digits = raw.replace(/\D/g, "")
  // Strip leading country code 1 for US numbers
  const local = digits.startsWith("1") && digits.length === 11 ? digits.slice(1) : digits
  if (local.length === 10) {
    return `(${local.slice(0, 3)}) ${local.slice(3, 6)}-${local.slice(6)}`
  }
  return raw
}

export function ProfilePage() {
  const { user, signOut } = useAuth()
  const { activeLocation } = useLocation()

  const [displayName, setDisplayName] = useState(user?.displayName ?? "")
  const [saving, setSaving] = useState(false)

  async function handleBlur() {
    if (!user) return
    const trimmed = displayName.trim()
    if (trimmed === (user.displayName ?? "").trim()) return

    setSaving(true)
    try {
      await updateUser(user.id, { displayName: trimmed })
      toast.success("Saved")
    } catch {
      toast.error("Failed to save. Please try again.")
    } finally {
      setSaving(false)
    }
  }

  async function handleLeaveKitchen() {
    if (!user) return
    const confirmed = window.confirm(
      "You'll lose access to this kitchen. Your manager can re-invite you later."
    )
    if (!confirmed) return

    try {
      if (activeLocation) await removeUserFromLocation(user.id, activeLocation.id)
      await signOut()
    } catch {
      toast.error("Something went wrong. Please try again.")
    }
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-lg mx-auto p-4 space-y-4">
        {/* Header with back arrow */}
        <div className="flex items-center gap-2 mb-2">
          <Link
            to="/settings"
            className="text-muted-foreground hover:text-foreground transition-colors p-1 -ml-1"
            aria-label="Back to Settings"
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
          </Link>
          <h1 className="text-xl font-semibold text-foreground">Profile</h1>
        </div>

        {/* Display Name */}
        <div className="rounded-[6px] border border-border bg-card p-4 space-y-3">
          <div className="space-y-1">
            <label
              htmlFor="displayName"
              className="text-xs font-medium text-muted-foreground uppercase tracking-wide"
            >
              Display Name
            </label>
            <Input
              id="displayName"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value.slice(0, 60))}
              onBlur={handleBlur}
              placeholder="Your name"
              disabled={saving}
              maxLength={60}
            />
            <p className="text-xs text-muted-foreground">Tap outside the field to save</p>
          </div>
        </div>

        {/* Phone Number */}
        <div className="rounded-[6px] border border-border bg-card p-4 space-y-1">
          <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            Phone Number
          </span>
          <p className="text-sm text-foreground mt-1">
            {user?.phone ? formatPhone(user.phone) : "—"}
          </p>
          <p className="text-xs text-muted-foreground">Phone number cannot be changed</p>
        </div>

        {/* Staff-only: Leave kitchen */}
        {user?.role === "staff" && (
          <div className="rounded-[6px] border border-border bg-card p-4">
            <p className="text-sm text-muted-foreground mb-3">
              Leaving removes your access to this kitchen. Your manager can re-invite you later.
            </p>
            <Button
              variant="destructive"
              className="w-full"
              onClick={handleLeaveKitchen}
            >
              Leave This Kitchen
            </Button>
          </div>
        )}

        {/* Sign Out */}
        <div className="pt-2">
          <Button
            variant="destructive"
            className="w-full"
            onClick={() => signOut()}
          >
            Sign Out
          </Button>
        </div>
      </div>
    </div>
  )
}
