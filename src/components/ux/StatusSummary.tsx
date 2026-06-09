import { cn } from "@/lib/utils"

interface StatusItem {
  label: string
  value: string | number
  color?: "default" | "success" | "warning" | "destructive"
}

interface StatusSummaryProps {
  items: StatusItem[]
}

export function StatusSummary({ items }: StatusSummaryProps) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {items.map((item) => (
        <div
          key={item.label}
          className="rounded-[6px] border border-border bg-card px-3 py-2.5 text-center"
        >
          <p
            className={cn(
              "text-xl font-bold",
              item.color === "success" && "text-success",
              item.color === "warning" && "text-warning",
              item.color === "destructive" && "text-destructive",
              (!item.color || item.color === "default") && "text-foreground"
            )}
          >
            {item.value}
          </p>
          <p className="text-[10px] font-medium text-muted-foreground mt-0.5 leading-tight">
            {item.label}
          </p>
        </div>
      ))}
    </div>
  )
}
