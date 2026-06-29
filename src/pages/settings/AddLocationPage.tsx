import { useState, useEffect, useRef } from "react"
import { useNavigate } from "react-router"
import { writeBatch, doc, collection, serverTimestamp, arrayUnion } from "firebase/firestore"
import { toast } from "sonner"
import { db } from "@/lib/firebase"
import { useAuth } from "@/hooks/useAuth"
import { useLocation } from "@/hooks/useLocation"
import { getSystemTemplatesForOnboarding } from "@/services/templates"
import { KitchenTypeStep } from "@/pages/onboarding/KitchenTypeStep"
import { CityStep } from "@/pages/onboarding/CityStep"
import { TemplatePickStep } from "@/pages/onboarding/TemplatePickStep"
import type { KitchenType, CityCode, Template } from "@/types"

const CITY_TIMEZONE_MAP: Record<CityCode, string> = {
  la: "America/Los_Angeles",
  houston: "America/Chicago",
  austin: "America/Chicago",
  miami: "America/New_York",
  portland: "America/Los_Angeles",
  generic: "America/Chicago",
}

const MAX_LOCATIONS = 20

export function AddLocationPage() {
  const { user } = useAuth()
  const { locations } = useLocation()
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
        .then((results) => { templatesCache.current = results })
        .catch(() => { templatesCache.current = [] })
    }
  }, [step, kitchenType, cityCode])

  // Limit check
  if (locations.length >= MAX_LOCATIONS) {
    return (
      <div className="flex-1 flex items-center justify-center p-4">
        <p className="text-sm text-muted-foreground">Maximum of {MAX_LOCATIONS} locations reached.</p>
      </div>
    )
  }

  const handleSubmit = async () => {
    if (!kitchenType || !cityCode || !selectedTemplateId || !user) return
    if (submitting) return
    if (!(cityCode in CITY_TIMEZONE_MAP)) {
      toast.error("Invalid city selection")
      return
    }

    const systemTemplate = templatesCache.current.find((t) => t.id === selectedTemplateId)
    if (!systemTemplate) {
      toast.error("Template not found. Please go back and try again.")
      return
    }

    setSubmitting(true)

    try {
      const batch = writeBatch(db)

      const locationRef = doc(collection(db, "locations"))
      const templateRef = doc(collection(db, "templates"))

      // Location document
      batch.set(locationRef, {
        ownerId: user.id,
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

      // Add location to user's locationIds and set as active
      batch.update(doc(db, "users", user.id), {
        locationIds: arrayUnion(locationRef.id),
        activeLocationId: locationRef.id,
      })

      await batch.commit()
      // Force page reload to re-fetch user with updated locationIds
      toast.success("Location added!")
      window.location.href = "/shift"
      return
    } catch {
      toast.error("Something went wrong. Please try again.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex-1 flex flex-col max-w-md mx-auto">
      <div className="flex items-center gap-2 px-4 pt-4">
        <button
          type="button"
          onClick={() => {
            if (step === 1) navigate(-1)
            else setStep((s) => (s - 1) as 1 | 2 | 3)
          }}
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
          </svg>
        </button>
        <h1 className="text-lg font-semibold text-foreground">Add Location</h1>
      </div>

      <p className="text-sm text-muted-foreground px-4 pb-2">
        Set up an additional kitchen with its own templates and staff.
      </p>

      {/* Step progress */}
      <div className="flex gap-2 px-6 pt-4">
        {[1, 2, 3].map((s) => (
          <div
            key={s}
            className={`h-1 flex-1 rounded-full transition-colors ${s <= step ? "bg-primary" : "bg-muted"}`}
          />
        ))}
      </div>

      {step === 1 && (
        <KitchenTypeStep value={kitchenType} onChange={setKitchenType} onNext={() => setStep(2)} />
      )}
      {step === 2 && (
        <CityStep value={cityCode} onChange={setCityCode} onNext={() => setStep(3)} onBack={() => setStep(1)} />
      )}
      {step === 3 && kitchenType && cityCode && (
        <TemplatePickStep
          kitchenType={kitchenType}
          cityCode={cityCode}
          selectedTemplateId={selectedTemplateId}
          onSelect={setSelectedTemplateId}
          onSubmit={handleSubmit}
          onBack={() => { setSelectedTemplateId(null); setStep(2) }}
        />
      )}
    </div>
  )
}
