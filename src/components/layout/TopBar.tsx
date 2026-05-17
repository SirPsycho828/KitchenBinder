import { LocationSwitcher } from "./LocationSwitcher"

export function TopBar() {
  return (
    <header className="h-13 flex items-center justify-between px-4 bg-cast-iron border-b border-white/10 shrink-0">
      <div className="flex items-center min-w-0 gap-3">
        <h1 className="font-heading text-lg text-cast-iron-foreground tracking-wide">
          KITCHENBINDER
        </h1>
        <LocationSwitcher />
      </div>
    </header>
  )
}
