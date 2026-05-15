import type { ReactNode } from "react"
import { LocationSwitcher } from "./LocationSwitcher"

interface TopBarProps {
  title: string
  action?: ReactNode
}

export function TopBar({ title, action }: TopBarProps) {
  return (
    <header className="h-12 flex items-center justify-between px-4 bg-white border-b border-neutral-200 shrink-0">
      <div className="flex items-center min-w-0">
        <LocationSwitcher />
        <h1 className="text-base font-semibold text-neutral-900 truncate">
          {title}
        </h1>
      </div>
      {action && <div className="shrink-0 ml-2">{action}</div>}
    </header>
  )
}
