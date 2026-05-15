import { Outlet } from "react-router"
import { TopBar } from "./TopBar"
import { BottomNav } from "./BottomNav"
import { OfflineBanner } from "@/components/OfflineBanner"

interface AppShellProps {
  title: string
  action?: React.ReactNode
}

export function AppShell({ title, action }: AppShellProps) {
  return (
    <div className="h-dvh flex flex-col bg-neutral-50">
      <TopBar title={title} action={action} />
      <OfflineBanner />
      <Outlet />
      <BottomNav />
    </div>
  )
}
