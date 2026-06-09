import { ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"

interface NameStepProps {
  value: string
  onChange: (v: string) => void
  onNext: () => void
  onBack: () => void
}

export function NameStep({ value, onChange, onNext, onBack }: NameStepProps) {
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
        What's your name?
      </h1>
      <p className="text-sm text-muted-foreground text-center mb-8">
        Your team will see this on shift records.
      </p>

      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="e.g. Chef Maria"
        className="w-full px-4 py-3 rounded-lg border border-border bg-card text-foreground text-sm placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary"
        autoFocus
        maxLength={50}
      />

      <div className="flex-1" />

      <Button
        className="w-full mt-6"
        size="lg"
        disabled={!value.trim()}
        onClick={onNext}
      >
        Next
      </Button>
    </div>
  )
}
