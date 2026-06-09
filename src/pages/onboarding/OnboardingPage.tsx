import { useState, useEffect, useRef } from "react"
import { useNavigate, Navigate, useSearchParams } from "react-router"
import { writeBatch, doc, setDoc, collection, serverTimestamp } from "firebase/firestore"
import { toast } from "sonner"
import { scheduleTour } from "@/components/ux/AppTour"
import { db, auth } from "@/lib/firebase"
import { useAuth } from "@/hooks/useAuth"
import { getSystemTemplatesForOnboarding } from "@/services/templates"
import { WelcomeStep } from "./WelcomeStep"
import { NameStep } from "./NameStep"
import { KitchenTypeStep } from "./KitchenTypeStep"
import { CityStep } from "./CityStep"
import { TemplatePickStep } from "./TemplatePickStep"
import { DoneStep } from "./DoneStep"
import type { KitchenType, CityCode, Template } from "@/types"

const CITY_TIMEZONE_MAP: Record<CityCode, string> = {
  la: "America/Los_Angeles",
  houston: "America/Chicago",
  austin: "America/Chicago",
  miami: "America/New_York",
  portland: "America/Los_Angeles",
  generic: "America/Chicago",
} as const

type WizardStep = "welcome" | 1 | 2 | 3 | 4 | "done"

const STEP_LABELS = ["Name", "Kitchen", "City", "Template"]
const TOTAL_DATA_STEPS = 4

export function OnboardingPage() {
  const { firebaseUser, user, loading, refreshUser } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const isRestart = searchParams.get("mode") === "restart"

  const [step, setStep] = useState<WizardStep>("welcome")
  const [displayName, setDisplayName] = useState("")
  const [kitchenType, setKitchenType] = useState<KitchenType | null>(null)
  const [cityCode, setCityCode] = useState<CityCode | null>(null)
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const templatesCache = useRef<Template[]>([])

  useEffect(() => {
    if (step === 4 && kitchenType && cityCode) {
      getSystemTemplatesForOnboarding(kitchenType, cityCode)
        .then((results) => {
          templatesCache.current = results
        })
        .catch(() => {
          templatesCache.current = []
        })
    }
  }, [step, kitchenType, cityCode])

  // Redirect existing users (unless restarting wizard)
  if (!loading && user && !isRestart) {
    return <Navigate to="/shift" replace />
  }

  if (!loading && !firebaseUser) {
    return <Navigate to="/login" replace />
  }

  if (loading) {
    return (
      <div className="h-dvh flex items-center justify-center bg-background">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    )
  }

  const handleSubmit = async () => {
    if (!kitchenType || !cityCode || !selectedTemplateId || !auth.currentUser) return
    if (submitting) return

    const systemTemplate = templatesCache.current.find((t) => t.id === selectedTemplateId)
    if (!systemTemplate) {
      toast.error("Template not found. Please go back and try again.")
      return
    }

    setSubmitting(true)

    try {
      const uid = auth.currentUser.uid
      const phone = auth.currentUser.phoneNumber ?? ""
      const email = auth.currentUser.email ?? ""

      const locationRef = doc(collection(db, "locations"))
      const templateRef = doc(collection(db, "templates"))

      // Create user doc first — Firestore rules for location/template
      // require the user doc to exist (isOwner check)
      await setDoc(doc(db, "users", uid), {
        phone,
        email,
        displayName: displayName.trim(),
        role: "owner",
        locationIds: [locationRef.id],
        activeLocationId: locationRef.id,
        createdAt: serverTimestamp(),
        lastActiveAt: serverTimestamp(),
      })

      // Now batch the location + template (rules can read user doc)
      const batch = writeBatch(db)

      batch.set(locationRef, {
        ownerId: uid,
        name: "",
        address: "",
        type: kitchenType,
        cityCode,
        timezone: CITY_TIMEZONE_MAP[cityCode],
        expectedShiftTime: null,
        activeShiftId: null,
        createdAt: serverTimestamp(),
      })

      batch.set(templateRef, {
        locationId: locationRef.id,
        name: systemTemplate.name,
        source: "custom",
        kitchenType: null,
        cityCode: null,
        items: systemTemplate.items,
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })

      await batch.commit()
      scheduleTour()
      await refreshUser()
      setStep("done")
    } catch {
      toast.error("Something went wrong. Tap to retry.", {
        action: {
          label: "Retry",
          onClick: () => handleSubmit(),
        },
      })
    } finally {
      setSubmitting(false)
    }
  }

  // --- Welcome screen (full-screen, primary bg) ---
  if (step === "welcome") {
    // Restart mode: welcome → done (skip data entry)
    return (
      <div className="h-dvh flex flex-col bg-primary">
        <div className="flex-1 flex items-center justify-center">
          <WelcomeStep
            isRestart={isRestart}
            onNext={() => setStep(isRestart ? "done" : 1)}
          />
        </div>
      </div>
    )
  }

  // --- Done screen (full-screen, background bg) ---
  if (step === "done") {
    return (
      <div className="h-dvh flex flex-col bg-background">
        <div className="flex-1 flex items-center justify-center">
          <DoneStep
            isRestart={isRestart}
            onFinish={() => navigate("/shift", { replace: true })}
          />
        </div>
      </div>
    )
  }

  // --- Data entry steps 1–4 ---
  const numericStep = step as number

  return (
    <div className="h-dvh flex flex-col bg-primary">
      {/* Header */}
      <div className="pt-12 pb-4 px-6 text-center">
        <h1 className="font-heading text-3xl text-white font-semibold">
          Set up your kitchen
        </h1>
        <p className="text-white/60 text-sm mt-1">
          Step {numericStep} of {TOTAL_DATA_STEPS}
        </p>
      </div>

      {/* Progress bar */}
      <div className="px-6 pb-6 space-y-2">
        <div className="flex gap-1.5">
          {Array.from({ length: TOTAL_DATA_STEPS }, (_, i) => (
            <div
              key={i}
              className={`h-1 flex-1 rounded-full transition-colors duration-300 ${
                i + 1 <= numericStep ? "bg-accent" : "bg-white/20"
              }`}
            />
          ))}
        </div>
        <div className="flex text-xs">
          {STEP_LABELS.map((label, i) => (
            <div
              key={label}
              className={`flex-1 text-center transition-colors duration-300 ${
                i + 1 <= numericStep ? "text-white/90" : "text-white/30"
              }`}
            >
              {label}
            </div>
          ))}
        </div>
      </div>

      {/* Content area */}
      <div className="flex-1 bg-background rounded-t-[12px] overflow-y-auto">
        <div className="max-w-md mx-auto">
          {step === 1 && (
            <NameStep
              value={displayName}
              onChange={setDisplayName}
              onNext={() => setStep(2)}
              onBack={() => setStep("welcome")}
            />
          )}

          {step === 2 && (
            <KitchenTypeStep
              value={kitchenType}
              onChange={setKitchenType}
              onNext={() => setStep(3)}
              onBack={() => setStep(1)}
            />
          )}

          {step === 3 && cityCode !== undefined && (
            <CityStep
              value={cityCode}
              onChange={setCityCode}
              onNext={() => setStep(4)}
              onBack={() => setStep(2)}
            />
          )}

          {step === 4 && kitchenType && cityCode && (
            <TemplatePickStep
              kitchenType={kitchenType}
              cityCode={cityCode}
              selectedTemplateId={selectedTemplateId}
              onSelect={setSelectedTemplateId}
              onSubmit={handleSubmit}
              onBack={() => {
                setSelectedTemplateId(null)
                setStep(3)
              }}
            />
          )}
        </div>
      </div>
    </div>
  )
}
