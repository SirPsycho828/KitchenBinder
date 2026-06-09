import { useState } from "react"
import { Link, useNavigate } from "react-router"
import { toast } from "sonner"
import { useAuth } from "@/hooks/useAuth"
import { useLocation } from "@/hooks/useLocation"
import { Button } from "@/components/ui/button"
import { ExportBinderDialog } from "@/components/ExportBinderDialog"
import {
  isNotificationEnabled,
  requestNotificationPermission,
  removeNotifications,
} from "@/lib/notifications"
import { ChevronRight, Plus, LogOut, Play, RotateCcw } from "lucide-react"
import { useTour } from "@/components/ux/AppTour"

interface NavItem {
  label: string
  to: string
  description: string
}

const ownerLinks: NavItem[] = [
  {
    label: "Location",
    to: "/settings/location",
    description: "Kitchen name, type, city, timezone",
  },
  {
    label: "Templates",
    to: "/settings/templates",
    description: "Shift checklists and inspection items",
  },
  {
    label: "Staff",
    to: "/settings/staff",
    description: "Invite and manage team members",
  },
  {
    label: "Audit Log",
    to: "/settings/audit-log",
    description: "Credential override history",
  },
  {
    label: "Profile",
    to: "/settings/profile",
    description: "Your name and account",
  },
]

const staffLinks: NavItem[] = [
  {
    label: "Profile",
    to: "/settings/profile",
    description: "Your name and account",
  },
]

export function SettingsPage() {
  const { user, signOut } = useAuth()
  const { activeLocation } = useLocation()
  const [exportBinderOpen, setExportBinderOpen] = useState(false)
  const { startTour } = useTour()
  const navigate = useNavigate()

  const links = user?.role === "owner" ? ownerLinks : staffLinks
  const isOwner = user?.role === "owner"

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-lg mx-auto p-4 space-y-3">
        <h1 className="font-heading text-2xl text-foreground font-semibold mb-4">Settings</h1>

        <div className="rounded-[6px] border border-border bg-card overflow-hidden divide-y divide-border">
          {links.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="flex items-center justify-between px-4 py-4 hover:bg-muted/50 active:bg-muted transition-colors"
            >
              <div className="flex flex-col gap-0.5">
                <span className="text-sm font-medium text-foreground">{item.label}</span>
                <span className="text-xs text-muted-foreground">{item.description}</span>
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground/40 shrink-0 ml-3" />
            </Link>
          ))}
        </div>

        {isOwner && (
          <div className="rounded-[6px] border border-border bg-card overflow-hidden">
            <Link
              to="/settings/add-location"
              className="w-full flex items-center justify-between px-4 py-4 hover:bg-muted/50 active:bg-muted transition-colors"
            >
              <div className="flex flex-col gap-0.5">
                <span className="text-sm font-semibold text-primary">Add Location</span>
                <span className="text-xs text-muted-foreground">Set up an additional kitchen</span>
              </div>
              <Plus className="w-4 h-4 text-primary shrink-0 ml-3" />
            </Link>
          </div>
        )}

        {isOwner && activeLocation?.id && (
          <div className="rounded-[6px] border border-border bg-card overflow-hidden">
            <button
              type="button"
              onClick={() => setExportBinderOpen(true)}
              className="w-full flex items-center justify-between px-4 py-4 hover:bg-muted/50 active:bg-muted transition-colors text-left"
            >
              <div className="flex flex-col gap-0.5">
                <span className="text-sm font-medium text-foreground">Export Binder</span>
                <span className="text-xs text-muted-foreground">Generate a compliance PDF for inspectors</span>
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground/40 shrink-0 ml-3" />
            </button>
          </div>
        )}

        <div className="rounded-[6px] border border-border bg-card overflow-hidden px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-medium text-foreground">Push Notifications</span>
              <span className="text-xs text-muted-foreground">
                {isNotificationEnabled() ? "Enabled" : "Disabled"}
              </span>
            </div>
            <button
              type="button"
              onClick={async () => {
                if (isNotificationEnabled()) {
                  await removeNotifications(user!.id)
                  window.location.reload()
                } else {
                  const granted = await requestNotificationPermission(user!.id)
                  if (!granted) toast.error("Notification permission denied")
                  else window.location.reload()
                }
              }}
              className={`relative w-11 h-6 rounded-full transition-colors ${
                isNotificationEnabled() ? "bg-primary" : "bg-muted"
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                  isNotificationEnabled() ? "translate-x-5" : ""
                }`}
              />
            </button>
          </div>
        </div>

        <div className="rounded-[6px] border border-border bg-card overflow-hidden divide-y divide-border">
          <button
            type="button"
            onClick={() => navigate("/onboarding?mode=restart")}
            className="w-full flex items-center justify-between px-4 py-4 hover:bg-muted/50 active:bg-muted transition-colors text-left"
          >
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-medium text-foreground">Restart Setup Wizard</span>
              <span className="text-xs text-muted-foreground">Walk through the initial setup again</span>
            </div>
            <RotateCcw className="w-4 h-4 text-muted-foreground/40 shrink-0 ml-3" />
          </button>
          <button
            type="button"
            onClick={() => {
              navigate("/shift")
              startTour()
            }}
            className="w-full flex items-center justify-between px-4 py-4 hover:bg-muted/50 active:bg-muted transition-colors text-left"
          >
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-medium text-foreground">Replay App Tour</span>
              <span className="text-xs text-muted-foreground">Walk through the app's main features</span>
            </div>
            <Play className="w-4 h-4 text-muted-foreground/40 shrink-0 ml-3" />
          </button>
        </div>

        <div className="pt-4">
          <Button
            variant="destructive"
            className="w-full rounded-[6px]"
            onClick={() => signOut()}
          >
            <LogOut className="w-4 h-4 mr-2" />
            Sign Out
          </Button>
        </div>
      </div>

      {isOwner && activeLocation?.id && (
        <ExportBinderDialog
          open={exportBinderOpen}
          onClose={() => setExportBinderOpen(false)}
          locationId={activeLocation.id}
        />
      )}
    </div>
  )
}
