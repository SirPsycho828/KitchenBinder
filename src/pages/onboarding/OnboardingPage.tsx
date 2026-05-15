import { useState, useEffect, useRef } from "react"
import { useNavigate, Navigate } from "react-router"
import { writeBatch, doc, collection, serverTimestamp } from "firebase/firestore"
import { toast } from "sonner"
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

  // Cache fetched templates so we can grab the selected one at submit time
  const templatesCache = useRef<Template[]>([])

  // Fetch and cache templates when step 3 is reached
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

  // Auth guard: already has user doc => redirect to /shift
  if (!loading && user) {
    return <Navigate to="/shift" replace />
  }

  // Auth guard: not authenticated at all => redirect to /login
  if (!loading && !firebaseUser) {
    return <Navigate to="/login" replace />
  }

  // Still loading auth state
  if (loading) {
    return (
      <div className="h-dvh flex items-center justify-center">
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

      const batch = writeBatch(db)

      // Pre-generate IDs
      const locationRef = doc(collection(db, "locations"))
      const templateRef = doc(collection(db, "templates"))

      // User document
      batch.set(doc(db, "users", uid), {
        phone,
        displayName: "",
        role: "owner",
        locationIds: [locationRef.id],
        activeLocationId: locationRef.id,
        createdAt: serverTimestamp(),
        lastActiveAt: serverTimestamp(),
      })

      // Location document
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

      // Template document (copy from system template)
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
    <div className="h-dvh flex flex-col max-w-md mx-auto">
      {/* Step progress indicator */}
      <div className="flex gap-2 px-6 pt-6">
        {[1, 2, 3].map((s) => (
          <div
            key={s}
            className={`h-1 flex-1 rounded-full transition-colors ${
              s <= step ? "bg-primary" : "bg-muted"
            }`}
          />
        ))}
      </div>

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
  )
}
