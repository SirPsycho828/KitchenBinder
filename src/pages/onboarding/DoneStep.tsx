import { Check } from "lucide-react"
import { Button } from "@/components/ui/button"

interface DoneStepProps {
  isRestart?: boolean
  onFinish: () => void
}

export function DoneStep({ isRestart, onFinish }: DoneStepProps) {
  return (
    <div className="flex flex-col items-center justify-center px-8 py-12 text-center">
      <div className="flex items-center justify-center h-16 w-16 rounded-full bg-primary/10 mb-6">
        <Check className="h-8 w-8 text-primary" />
      </div>
      <h1 className="font-heading text-2xl text-foreground font-semibold mb-3">
        {isRestart ? "You're all set!" : "Your kitchen is ready!"}
      </h1>
      <p className="text-sm text-muted-foreground max-w-[280px] mb-10 leading-relaxed">
        {isRestart
          ? "Head back to your dashboard to continue working."
          : "Your location, checklist, and profile are set up. Start your first shift whenever you're ready."}
      </p>
      <Button size="lg" className="w-full max-w-[280px]" onClick={onFinish}>
        {isRestart ? "Back to Dashboard" : "Go to Dashboard"}
      </Button>
    </div>
  )
}
