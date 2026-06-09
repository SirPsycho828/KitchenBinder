import { Button } from "@/components/ui/button"

interface WelcomeStepProps {
  isRestart?: boolean
  onNext: () => void
}

export function WelcomeStep({ isRestart, onNext }: WelcomeStepProps) {
  return (
    <div className="flex flex-col items-center justify-center px-8 py-12 text-center">
      <div className="text-6xl mb-6" role="img" aria-label="clipboard">
        📋
      </div>
      <h1 className="font-heading text-3xl text-white font-semibold mb-3">
        {isRestart ? "Welcome back!" : "Welcome to KitchenBinder"}
      </h1>
      <p className="text-white/60 text-sm max-w-[280px] mb-10 leading-relaxed">
        {isRestart
          ? "Let's walk through your setup to make sure everything looks right."
          : "We'll get your kitchen set up in a few quick steps — your name, kitchen type, location, and a starting checklist."}
      </p>
      <Button
        size="lg"
        className="w-full max-w-[280px] bg-white text-primary hover:bg-white/90 font-semibold"
        onClick={onNext}
      >
        {isRestart ? "Let's Go" : "Get Started"}
      </Button>
    </div>
  )
}
