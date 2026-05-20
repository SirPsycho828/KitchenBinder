import { LocationSwitcher } from "./LocationSwitcher"

export function TopBar() {
  return (
    <header className="h-13 flex items-center justify-between px-4 bg-card border-b border-border shrink-0">
      <div className="flex items-center min-w-0 gap-3">
        <h1 className="font-heading text-lg text-foreground font-semibold">
          KitchenBinder
        </h1>
        <LocationSwitcher />
      </div>
    </header>
  )
}
