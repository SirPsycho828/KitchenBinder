import { Link } from "react-router"
import { ChevronRight } from "lucide-react"

interface NextStepCardProps {
  title: string
  description: string
  to: string
  icon?: React.ReactNode
}

export function NextStepCard({ title, description, to, icon }: NextStepCardProps) {
  return (
    <Link
      to={to}
      className="flex items-center gap-3 rounded-[6px] border-l-3 border-l-accent border border-border bg-card p-3.5 hover:bg-muted/40 transition-colors group"
    >
      {icon && (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] bg-accent/10 text-accent">
          {icon}
        </div>
      )}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-foreground">{title}</p>
        <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
      </div>
      <ChevronRight className="h-4 w-4 text-muted-foreground/50 shrink-0 group-hover:translate-x-0.5 transition-transform" />
    </Link>
  )
}
