import { useState } from "react"
import { Lightbulb, X } from "lucide-react"

interface GuidanceTipProps {
  id: string
  children: React.ReactNode
  icon?: React.ReactNode
}

export function GuidanceTip({ id, children, icon }: GuidanceTipProps) {
  const storageKey = `ux-tip-${id}`
  const [dismissed, setDismissed] = useState(
    () => localStorage.getItem(storageKey) === "true"
  )

  if (dismissed) return null

  function handleDismiss() {
    localStorage.setItem(storageKey, "true")
    setDismissed(true)
  }

  return (
    <div className="flex items-start gap-2.5 rounded-[6px] border border-border bg-secondary/50 p-3 text-sm">
      <span className="mt-0.5 shrink-0 text-muted-foreground">
        {icon ?? <Lightbulb className="h-4 w-4" />}
      </span>
      <p className="flex-1 text-muted-foreground leading-relaxed">{children}</p>
      <button
        type="button"
        onClick={handleDismiss}
        className="shrink-0 text-muted-foreground hover:text-foreground transition-colors"
        aria-label="Dismiss tip"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}
