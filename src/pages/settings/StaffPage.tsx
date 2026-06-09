import { useState, useEffect, useCallback } from "react"
import { useNavigate } from "react-router"
import { toast } from "sonner"
import { useAuth } from "@/hooks/useAuth"
import { useLocation } from "@/hooks/useLocation"
import { getStaffForLocation, removeUserFromLocation } from "@/services/users"
import { getPendingInvitesForLocation, deleteInvite } from "@/services/staffInvites"
import { InviteStaffDialog } from "@/components/InviteStaffDialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import type { User, StaffInvite } from "@/types"
import { PageIntro } from "@/components/ux/PageIntro"
import { GuidanceTip } from "@/components/ux/GuidanceTip"

function formatPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "")
  const local = digits.startsWith("1") && digits.length === 11 ? digits.slice(1) : digits
  if (local.length === 10) {
    return `(${local.slice(0, 3)}) ${local.slice(3, 6)}-${local.slice(6)}`
  }
  return raw
}

export function StaffPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { activeLocation } = useLocation()

  const [staff, setStaff] = useState<User[]>([])
  const [invites, setInvites] = useState<StaffInvite[]>([])
  const [loading, setLoading] = useState(true)
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false)

  const loadData = useCallback(async () => {
    if (!activeLocation?.id) return
    const [staffList, inviteList] = await Promise.all([
      getStaffForLocation(activeLocation.id),
      getPendingInvitesForLocation(activeLocation.id),
    ])

    // Owner first, then alphabetical by displayName
    const sorted = [...staffList].sort((a, b) => {
      if (a.role === "owner" && b.role !== "owner") return -1
      if (b.role === "owner" && a.role !== "owner") return 1
      return (a.displayName ?? "").localeCompare(b.displayName ?? "")
    })

    setStaff(sorted)
    setInvites(inviteList)
  }, [activeLocation?.id])

  useEffect(() => {
    setLoading(true)
    loadData().finally(() => setLoading(false))
  }, [loadData])

  async function handleRemove(member: User) {
    const name = member.displayName || "This staff member"
    const confirmed = window.confirm(
      `Remove ${name}?\n\nThey will lose access to this kitchen immediately.\nTheir credential records will be kept.`
    )
    if (!confirmed) return

    try {
      if (activeLocation) await removeUserFromLocation(member.id, activeLocation.id)
      toast.success("Staff member removed")
      await loadData()
    } catch {
      toast.error("Failed to remove staff member. Please try again.")
    }
  }

  async function handleCancelInvite(invite: StaffInvite) {
    try {
      await deleteInvite(invite.id)
      toast.success("Invite cancelled")
      await loadData()
    } catch {
      toast.error("Failed to cancel invite. Please try again.")
    }
  }

  const totalCount = staff.length + invites.length
  const atCapacity = totalCount >= 20

  const existingPhones = [
    ...staff.map((s) => s.phone),
    ...invites.map((i) => i.phone),
  ]

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center min-h-screen">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-lg mx-auto p-4 space-y-4">
        {/* Page header */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate("/settings")}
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
          </button>
          <h1 className="text-xl font-semibold text-foreground">Staff</h1>
        </div>

        <PageIntro>
          Invite team members by phone number. They'll sign in with the same number to join your kitchen automatically.
        </PageIntro>

        {/* Invite button */}
        <div>
          {atCapacity ? (
            <p className="text-sm text-muted-foreground text-center py-2">
              Maximum 20 team members reached
            </p>
          ) : (
            <Button
              className="w-full"
              onClick={() => setInviteDialogOpen(true)}
            >
              + Invite Staff Member
            </Button>
          )}
          {!atCapacity && totalCount > 0 && (
            <p className="text-xs text-muted-foreground text-center mt-1">
              {staff.length} active{invites.length > 0 ? `, ${invites.length} pending` : ""} · {20 - totalCount} spots remaining
            </p>
          )}
        </div>

        {/* Active Staff section */}
        <section>
          <h2 className="text-xs font-semibold text-muted-foreground mb-2">
            Active ({staff.length})
          </h2>
          <div className="rounded-[6px] border border-border bg-card overflow-hidden divide-y divide-border">
            {staff.map((member) => (
              <div key={member.id} className="flex items-center gap-3 p-4">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">
                    {member.displayName ? (
                      member.displayName
                    ) : (
                      <span className="text-muted-foreground">No name</span>
                    )}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {formatPhone(member.phone)}
                  </p>
                </div>

                <Badge
                  className={
                    member.role === "owner"
                      ? "bg-primary text-white border-transparent hover:bg-primary shrink-0"
                      : "bg-secondary text-white border-transparent hover:bg-secondary shrink-0"
                  }
                >
                  {member.role === "owner" ? "Owner" : "Staff"}
                </Badge>

                {member.role !== "owner" && (
                  <button
                    type="button"
                    onClick={() => handleRemove(member)}
                    className="text-red-500 hover:text-red-700 transition-colors text-lg leading-none shrink-0 ml-1"
                    aria-label={`Remove ${member.displayName || "staff member"}`}
                  >
                    ✕
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Pending Invites section */}
        {invites.length > 0 && (
          <section>
            <h2 className="text-xs font-semibold text-muted-foreground mb-2">
              Pending invites ({invites.length})
            </h2>
            <div className="rounded-[6px] border border-border bg-card overflow-hidden divide-y divide-border">
              {invites.map((invite) => (
                <div key={invite.id} className="flex items-center gap-3 p-4">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">
                      {invite.displayName}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {formatPhone(invite.phone)}
                    </p>
                  </div>

                  <Badge className="bg-amber-500 text-white border-transparent hover:bg-amber-500 shrink-0">
                    Pending
                  </Badge>

                  <button
                    type="button"
                    onClick={() => handleCancelInvite(invite)}
                    className="text-sm text-muted-foreground hover:text-foreground transition-colors shrink-0 ml-1"
                  >
                    Cancel
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {invites.length > 0 && (
          <GuidanceTip id="staff-invite-instructions">
            Tell invited staff to download KitchenBinder and sign in with the same phone number you used. They'll be added automatically.
          </GuidanceTip>
        )}
      </div>

      {activeLocation?.id && (
        <InviteStaffDialog
          open={inviteDialogOpen}
          onOpenChange={setInviteDialogOpen}
          locationId={activeLocation.id}
          userId={user?.id ?? ""}
          onInviteSent={loadData}
          existingPhones={existingPhones}
        />
      )}
    </div>
  )
}
