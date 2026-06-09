import { Outlet } from "react-router"
import { TopBar } from "./TopBar"
import { BottomNav } from "./BottomNav"
import { OfflineBanner } from "@/components/OfflineBanner"
import { TourProvider } from "@/components/ux/AppTour"

export function AppShell() {
  return (
    <TourProvider>
      <div className="h-dvh flex flex-col bg-background max-w-lg mx-auto w-full">
        <TopBar />
        <OfflineBanner />
        <main className="flex-1 flex flex-col min-h-0">
          <Outlet />
        </main>
        <BottomNav />
      </div>
    </TourProvider>
  )
}
