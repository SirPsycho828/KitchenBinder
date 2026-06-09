import { ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { KitchenType } from "@/types"

interface KitchenTypeStepProps {
  value: KitchenType | null
  onChange: (v: KitchenType | null) => void
  onNext: () => void
  onBack?: () => void
}

const KITCHEN_OPTIONS: { type: KitchenType; icon: string; label: string }[] = [
  { type: "food_truck", icon: "\u{1F69A}", label: "Food Truck" },
  { type: "ghost_kitchen", icon: "\u{1F47B}", label: "Ghost Kitchen" },
  { type: "commissary", icon: "\u{1F3ED}", label: "Commissary" },
  { type: "small_kitchen", icon: "\u{1F373}", label: "Small Kitchen" },
]

export function KitchenTypeStep({ value, onChange, onNext, onBack }: KitchenTypeStepProps) {
  return (
    <div className="flex flex-1 flex-col px-6 pt-6 pb-6">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-1 text-sm text-muted-foreground mb-6 min-h-[44px] self-start"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>
      )}

      <h1 className="text-2xl font-bold text-center mb-8">
        What kind of kitchen do you run?
      </h1>

      <div className="grid grid-cols-2 gap-4 flex-1">
        {KITCHEN_OPTIONS.map((option) => {
          const selected = value === option.type
          return (
            <button
              key={option.type}
              type="button"
              onClick={() => onChange(selected ? null : option.type)}
              className={`flex flex-col items-center justify-center gap-2 min-h-[112px] rounded-lg border-2 transition-colors ${
                selected
                  ? "border-primary bg-primary/5"
                  : "border-border bg-card hover:border-primary/40"
              }`}
            >
              <span className="text-4xl" role="img" aria-label={option.label}>
                {option.icon}
              </span>
              <span className="text-sm font-medium">{option.label}</span>
            </button>
          )
        })}
      </div>

      <Button
        className="w-full mt-6"
        size="lg"
        disabled={!value}
        onClick={onNext}
      >
        Next
      </Button>
    </div>
  )
}
