import { useState, useEffect, useRef } from "react"
import { useNavigate, Navigate } from "react-router"
import { writeBatch, doc, setDoc, collection, serverTimestamp } from "firebase/firestore"
import { toast } from "sonner"
import { scheduleTour } from "@/components/ux/AppTour"
import { db, auth } from "@/lib/firebase"
import { useAuth } from "@/hooks/useAuth"
import { getSystemTemplatesForOnboarding } from "@/services/templates"
import { KitchenTypeStep } from "./KitchenTypeStep"
import { CityStep } from "./CityStep"
import { TemplatePickStep } from "./TemplatePickStep"
import type { KitchenType, CityCode, Template } from "@/types"

const CITY_TIMEZONE_MAP: Record<CityCode, string> = {
  la: "America/Los_Angeles",
  houston: "America/Chicago",
  austin: "America/Chicago",
  miami: "America/New_York",
  portland: "America/Los_Angeles",
  generic: "America/Chicago",
} as const

export function OnboardingPage() {
  const { firebaseUser, user, loading, refreshUser } = useAuth()
  const navigate = useNavigate()

  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [kitchenType, setKitchenType] = useState<KitchenType | null>(null)
  const [cityCode, setCityCode] = useState<CityCode | null>(null)
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const templatesCache = useRef<Template[]>([])

  useEffect(() => {
    if (step === 3 && kitchenType && cityCode) {
      getSystemTemplatesForOnboarding(kitchenType, cityCode)
        .then((results) => {
          templatesCache.current = results
        })
        .catch(() => {
          templatesCache.current = []
        })
    }
  }, [step, kitchenType, cityCode])

  if (!loading && user) {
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
        displayName: "",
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
      navigate("/shift", { replace: true })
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

  return (
    <div className="h-dvh flex flex-col bg-primary">
      {/* Header */}
      <div className="pt-12 pb-4 px-6 text-center">
        <h1 className="font-heading text-3xl text-white font-semibold">
          Set up your kitchen
        </h1>
        <p className="text-white/60 text-sm mt-1">
          Step {step} of 3
        </p>
      </div>

      {/* Progress bar */}
      <div className="px-6 pb-6 space-y-2">
        <div className="flex gap-1.5">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={`h-1 flex-1 rounded-full transition-colors duration-300 ${
                s <= step ? "bg-accent" : "bg-white/20"
              }`}
            />
          ))}
        </div>
        <div className="flex text-xs">
          {(["Kitchen Type", "City", "Template"] as const).map((label, i) => (
            <div
              key={label}
              className={`flex-1 text-center transition-colors duration-300 ${
                i + 1 <= step ? "text-white/90" : "text-white/30"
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
            <KitchenTypeStep
              value={kitchenType}
              onChange={setKitchenType}
              onNext={() => setStep(2)}
            />
          )}

          {step === 2 && cityCode !== undefined && (
            <CityStep
              value={cityCode}
              onChange={setCityCode}
              onNext={() => setStep(3)}
              onBack={() => setStep(1)}
            />
          )}

          {step === 3 && kitchenType && cityCode && (
            <TemplatePickStep
              kitchenType={kitchenType}
              cityCode={cityCode}
              selectedTemplateId={selectedTemplateId}
              onSelect={setSelectedTemplateId}
              onSubmit={handleSubmit}
              onBack={() => {
                setSelectedTemplateId(null)
                setStep(2)
              }}
            />
          )}
        </div>
      </div>
    </div>
  )
}
