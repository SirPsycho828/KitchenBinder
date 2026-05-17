import type { ReactNode } from "react"
import { LocationSwitcher } from "./LocationSwitcher"

interface TopBarProps {
  title: string
  action?: ReactNode
}

export function TopBar({ title, action }: TopBarProps) {
  return (
    <header className="h-13 flex items-center justify-between px-4 bg-cast-iron border-b border-white/10 shrink-0">
      <div className="flex items-center min-w-0 gap-2">
        <LocationSwitcher />
        <h1 className="font-heading text-lg text-cast-iron-foreground tracking-wide truncate">
          {title.toUpperCase()}
        </h1>
      </div>
      {action && <div className="shrink-0 ml-2">{action}</div>}
    </header>
  )
}
