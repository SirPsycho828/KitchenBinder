import { useState } from "react"
import { Link } from "react-router"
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

  const links = user?.role === "owner" ? ownerLinks : staffLinks
  const isOwner = user?.role === "owner"

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-lg mx-auto p-4 space-y-2">
        <h1 className="text-xl font-semibold text-neutral-900 mb-4">Settings</h1>

        <div className="rounded-xl border border-neutral-200 bg-white overflow-hidden divide-y divide-neutral-200">
          {links.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="flex items-center justify-between px-4 py-4 hover:bg-neutral-50 active:bg-neutral-100 transition-colors"
            >
              <div className="flex flex-col gap-0.5">
                <span className="text-sm font-medium text-neutral-900">{item.label}</span>
                <span className="text-xs text-neutral-500">{item.description}</span>
              </div>
              <span className="text-neutral-400 text-lg leading-none ml-3">›</span>
            </Link>
          ))}
        </div>

        {isOwner && (
          <div className="rounded-xl border border-neutral-200 bg-white overflow-hidden">
            <Link
              to="/settings/add-location"
              className="w-full flex items-center justify-between px-4 py-4 hover:bg-neutral-50 active:bg-neutral-100 transition-colors"
            >
              <div className="flex flex-col gap-0.5">
                <span className="text-sm font-medium text-teal-700">Add Location</span>
                <span className="text-xs text-neutral-500">Set up an additional kitchen</span>
              </div>
              <span className="text-teal-400 text-lg leading-none ml-3">+</span>
            </Link>
          </div>
        )}

        {isOwner && activeLocation?.id && (
          <div className="rounded-xl border border-neutral-200 bg-white overflow-hidden">
            <button
              type="button"
              onClick={() => setExportBinderOpen(true)}
              className="w-full flex items-center justify-between px-4 py-4 hover:bg-neutral-50 active:bg-neutral-100 transition-colors text-left"
            >
              <div className="flex flex-col gap-0.5">
                <span className="text-sm font-medium text-neutral-900">Export Binder</span>
                <span className="text-xs text-neutral-500">Generate a compliance PDF for inspectors</span>
              </div>
              <span className="text-neutral-400 text-lg leading-none ml-3">›</span>
            </button>
          </div>
        )}

        <div className="rounded-xl border border-neutral-200 bg-white overflow-hidden px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-medium text-neutral-900">Push Notifications</span>
              <span className="text-xs text-neutral-500">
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
                isNotificationEnabled() ? "bg-teal-600" : "bg-neutral-300"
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

        <div className="pt-4">
          <Button
            variant="destructive"
            className="w-full"
            onClick={() => signOut()}
          >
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
