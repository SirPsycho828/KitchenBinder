import { ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { CityCode } from "@/types"

interface CityStepProps {
  value: CityCode | null
  onChange: (v: CityCode) => void
  onNext: () => void
  onBack: () => void
}

const CITY_OPTIONS: { code: CityCode; label: string }[] = [
  { code: "la", label: "Los Angeles, CA" },
  { code: "houston", label: "Houston, TX" },
  { code: "austin", label: "Austin, TX" },
  { code: "miami", label: "Miami, FL" },
  { code: "portland", label: "Portland, OR" },
  { code: "generic", label: "Other / I'll customize later" },
]

export function CityStep({ value, onChange, onNext, onBack }: CityStepProps) {
  return (
    <div className="flex flex-1 flex-col px-6 pt-6 pb-6">
      <button
        type="button"
        onClick={onBack}
        className="flex items-center gap-1 text-sm text-muted-foreground mb-6 min-h-[44px] self-start"
      >
        <ArrowLeft className="h-4 w-4" />
        Back
      </button>

      <h1 className="text-2xl font-bold text-center mb-2">
        Where are you based?
      </h1>
      <p className="text-sm text-muted-foreground text-center mb-8">
        We'll set up your checklists based on local inspection requirements.
      </p>

      <div className="flex flex-col gap-2 flex-1">
        {CITY_OPTIONS.map((option) => {
          const selected = value === option.code
          return (
            <button
              key={option.code}
              type="button"
              onClick={() => onChange(option.code)}
              className={`flex items-center gap-3 min-h-[56px] px-4 rounded-lg border transition-colors ${
                selected
                  ? "border-primary bg-primary/5"
                  : "border-border bg-card hover:border-primary/40"
              }`}
            >
              <span
                className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                  selected ? "border-primary" : "border-muted-foreground/40"
                }`}
              >
                {selected && (
                  <span className="h-2.5 w-2.5 rounded-full bg-primary" />
                )}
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
