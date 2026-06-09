import { createContext, useContext, useState, useCallback, useEffect, useRef } from "react"
import { Joyride, EVENTS, STATUS, type Step, type TooltipRenderProps, type EventData } from "react-joyride"
import { useAuth } from "@/hooks/useAuth"

const TOUR_STORAGE_KEY = "kitchenbinder-tour-completed"
const TOUR_PENDING_KEY = "kitchenbinder-tour-pending"

// --- Tour steps ---

const ownerSteps: Step[] = [
  {
    target: '[data-tour="shift-tab"]',
    title: "Your Dashboard",
    content: "This is your home base. See your shift status, credential alerts, and recent activity.",
    skipBeacon: true,
    buttons: ["back", "close", "primary", "skip"],
  },
  {
    target: '[data-tour="start-shift"]',
    title: "Start a Shift",
    content: "Tap here to open your shift checklist. Complete items with temperatures, notes, and photos.",
    skipBeacon: true,
    buttons: ["back", "close", "primary", "skip"],
  },
  {
    target: '[data-tour="history-tab"]',
    title: "Shift History",
    content: "Review completed shifts and export compliance PDFs for health inspectors.",
    skipBeacon: true,
    buttons: ["back", "close", "primary", "skip"],
  },
  {
    target: '[data-tour="credentials-tab"]',
    title: "Credentials",
    content: "Track food handler permits and licenses. You'll get SMS alerts before they expire.",
    skipBeacon: true,
    buttons: ["back", "close", "primary", "skip"],
  },
  {
    target: '[data-tour="settings-tab"]',
    title: "Settings",
    content: "Manage your team, customize templates, update your location, and export your binder.",
    skipBeacon: true,
    buttons: ["back", "close", "primary", "skip"],
  },
]

const staffSteps: Step[] = [
  {
    target: '[data-tour="shift-tab"]',
    title: "Your Dashboard",
    content: "This is your home base. Start shifts and see your recent activity here.",
    skipBeacon: true,
    buttons: ["back", "close", "primary", "skip"],
  },
  {
    target: '[data-tour="start-shift"]',
    title: "Start a Shift",
    content: "Tap here to open your shift checklist. Complete each item with readings and photos.",
    skipBeacon: true,
    buttons: ["back", "close", "primary", "skip"],
  },
  {
    target: '[data-tour="history-tab"]',
    title: "Your Shift History",
    content: "Review your completed shifts and see how you did.",
    skipBeacon: true,
    buttons: ["back", "close", "primary", "skip"],
  },
  {
    target: '[data-tour="credentials-tab"]',
    title: "Your Credentials",
    content: "View your food handler permits and licenses. Keep them up to date to avoid shift blocks.",
    skipBeacon: true,
    buttons: ["back", "close", "primary", "skip"],
  },
]

// --- Custom tooltip ---

function TourTooltip({
  backProps,
  closeProps,
  index,
  isLastStep,
  primaryProps,
  size,
  skipProps,
  step,
  tooltipProps,
}: TooltipRenderProps) {
  return (
    <div
      {...tooltipProps}
      className="relative bg-card border border-border rounded-[8px] shadow-lg max-w-[320px] w-[calc(100vw-32px)] p-4"
    >
      <button
        {...closeProps}
        type="button"
        className="absolute top-3 right-3 text-muted-foreground hover:text-foreground transition-colors text-sm leading-none"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </button>

      {step.title && (
        <h3 className="font-heading text-base font-semibold text-foreground pr-6">
          {step.title as string}
        </h3>
      )}
      <p className="text-sm text-muted-foreground mt-1">{step.content as string}</p>

      <div className="flex items-center justify-between mt-4">
        <button
          {...skipProps}
          type="button"
          className="text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          Skip tour
        </button>
        <div className="flex items-center gap-2">
          {index > 0 && (
            <button
              {...backProps}
              type="button"
              className="px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground border border-border rounded-[6px] transition-colors"
            >
              Back
            </button>
          )}
          <button
            {...primaryProps}
            type="button"
            className="px-3 py-1.5 text-xs font-semibold text-white bg-primary hover:bg-primary/90 rounded-[6px] transition-colors"
          >
            {isLastStep ? "Done" : `Next (${index + 1}/${size})`}
          </button>
        </div>
      </div>
    </div>
  )
}

// --- Context ---

interface TourContextValue {
  startTour: () => void
  isTourCompleted: boolean
}

const TourContext = createContext<TourContextValue>({
  startTour: () => {},
  isTourCompleted: false,
})

export function useTour() {
  return useContext(TourContext)
}

// --- Provider ---

export function TourProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth()
  const [run, setRun] = useState(false)
  const hasAutoStarted = useRef(false)

  const isTourCompleted = localStorage.getItem(TOUR_STORAGE_KEY) === "true"

  // Auto-start tour for any user who hasn't completed it yet —
  // covers both new users (via scheduleTour) and existing users
  // who signed up before the tour feature was added.
  useEffect(() => {
    if (hasAutoStarted.current) return
    if (localStorage.getItem(TOUR_STORAGE_KEY) === "true") return
    if (!user) return

    hasAutoStarted.current = true
    localStorage.removeItem(TOUR_PENDING_KEY)
    const timer = setTimeout(() => setRun(true), 800)
    return () => clearTimeout(timer)
  }, [user])

  const startTour = useCallback(() => {
    localStorage.removeItem(TOUR_STORAGE_KEY)
    localStorage.removeItem(TOUR_PENDING_KEY)
    // Small delay to let DOM render if navigating
    setTimeout(() => setRun(true), 500)
  }, [])

  const handleEvent = useCallback((data: EventData) => {
    const { status, type } = data

    if (status === STATUS.FINISHED || status === STATUS.SKIPPED) {
      setRun(false)
      localStorage.setItem(TOUR_STORAGE_KEY, "true")
      localStorage.removeItem(TOUR_PENDING_KEY)
    }

    // Skip missing targets gracefully
    if (type === EVENTS.TARGET_NOT_FOUND) {
      // Joyride handles this automatically in uncontrolled mode
    }
  }, [])

  const steps = user?.role === "owner" ? ownerSteps : staffSteps

  return (
    <TourContext.Provider value={{ startTour, isTourCompleted }}>
      {children}
      <Joyride
        steps={steps}
        run={run}
        continuous
        scrollToFirstStep
        tooltipComponent={TourTooltip}
        onEvent={handleEvent}
        styles={{
          overlay: {
            backgroundColor: "rgba(0, 0, 0, 0.4)",
          },
        }}
      />
    </TourContext.Provider>
  )
}

/** Call this after onboarding to trigger the tour on next dashboard load */
export function scheduleTour() {
  localStorage.setItem(TOUR_PENDING_KEY, "true")
}
