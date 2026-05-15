import { NavLink } from "react-router"
import { ClipboardCheck, Clock, ShieldCheck, Settings } from "lucide-react"
import { useAuth } from "@/hooks/useAuth"

const tabs = [
  { to: "/shift", icon: ClipboardCheck, label: "Shift", roles: ["owner", "staff"] },
  { to: "/history", icon: Clock, label: "History", roles: ["owner", "staff"] },
  { to: "/credentials", icon: ShieldCheck, label: "Creds", roles: ["owner", "staff"] },
  { to: "/settings", icon: Settings, label: "Settings", roles: ["owner"] },
] as const

export function BottomNav() {
  const { user } = useAuth()
  const role = user?.role ?? "staff"

  const visibleTabs = tabs.filter((tab) =>
    (tab.roles as readonly string[]).includes(role)
  )

  return (
    <nav className="h-16 flex items-stretch bg-white border-t border-neutral-200 shrink-0">
      {visibleTabs.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          className={({ isActive }) =>
            `flex-1 flex flex-col items-center justify-center gap-0.5 text-xs font-medium transition-colors ${
              isActive
                ? "text-primary"
                : "text-neutral-400 hover:text-neutral-600"
            }`
          }
        >
          <tab.icon className="h-5 w-5" />
          <span>{tab.label}</span>
        </NavLink>
      ))}
    </nav>
  )
}
