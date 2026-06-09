import { NavLink } from "react-router"
import { ClipboardCheck, Clock, ShieldCheck, Settings } from "lucide-react"
import { useAuth } from "@/hooks/useAuth"

const tabs = [
  { to: "/shift", icon: ClipboardCheck, label: "Shift", roles: ["owner", "staff"], tourId: "shift-tab" },
  { to: "/history", icon: Clock, label: "History", roles: ["owner", "staff"], tourId: "history-tab" },
  { to: "/credentials", icon: ShieldCheck, label: "Creds", roles: ["owner", "staff"], tourId: "credentials-tab" },
  { to: "/settings", icon: Settings, label: "Settings", roles: ["owner"], tourId: "settings-tab" },
] as const

export function BottomNav() {
  const { user } = useAuth()
  const role = user?.role ?? "staff"

  const visibleTabs = tabs.filter((tab) =>
    (tab.roles as readonly string[]).includes(role)
  )

  return (
    <nav className="h-16 flex items-stretch bg-card border-t border-border shrink-0 pb-[env(safe-area-inset-bottom)]">
      {visibleTabs.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          data-tour={tab.tourId}
          className={({ isActive }) =>
            `flex-1 flex flex-col items-center justify-center gap-0.5 text-xs font-medium transition-colors duration-150 ${
              isActive
                ? "text-primary"
                : "text-muted-foreground hover:text-foreground"
            }`
          }
        >
          {({ isActive }) => (
            <>
              <div className="relative">
                <tab.icon className="h-5 w-5" />
                {isActive && (
                  <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-4 h-0.5 bg-primary rounded-full" />
                )}
              </div>
              <span className="mt-1">{tab.label}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )
}
