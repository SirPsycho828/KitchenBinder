import { useState, useEffect } from "react"
import { useNavigate } from "react-router"
import { toast } from "sonner"
import { useLocation } from "@/hooks/useLocation"
import { updateLocation } from "@/services/locations"
import { Input } from "@/components/ui/input"
import type { Location, KitchenType, CityCode } from "@/types"

const KITCHEN_TYPE_OPTIONS: { value: KitchenType; label: string }[] = [
  { value: "food_truck", label: "Food Truck" },
  { value: "ghost_kitchen", label: "Ghost Kitchen" },
  { value: "commissary", label: "Commissary" },
  { value: "small_kitchen", label: "Small Kitchen" },
]

const CITY_OPTIONS: { value: CityCode; label: string }[] = [
  { value: "la", label: "Los Angeles CA" },
  { value: "houston", label: "Houston TX" },
  { value: "austin", label: "Austin TX" },
  { value: "miami", label: "Miami FL" },
  { value: "portland", label: "Portland OR" },
  { value: "generic", label: "Other" },
]

const TIMEZONE_OPTIONS: { value: string; label: string }[] = [
  { value: "America/New_York", label: "Eastern (America/New_York)" },
  { value: "America/Chicago", label: "Central (America/Chicago)" },
  { value: "America/Denver", label: "Mountain (America/Denver)" },
  { value: "America/Los_Angeles", label: "Pacific (America/Los_Angeles)" },
  { value: "America/Anchorage", label: "Alaska (America/Anchorage)" },
  { value: "Pacific/Honolulu", label: "Hawaii (Pacific/Honolulu)" },
]

const SELECT_CLASS =
  "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"

interface FieldErrors {
  name?: string
  address?: string
}

export function LocationSettingsPage() {
  const navigate = useNavigate()
  const { activeLocation, loading: locationLoading } = useLocation()

  const [location, setLocation] = useState<Location | null>(null)
  const [loading, setLoading] = useState(true)

  // Local controlled values for text inputs
  const [name, setName] = useState("")
  const [address, setAddress] = useState("")
  const [errors, setErrors] = useState<FieldErrors>({})

  useEffect(() => {
    if (locationLoading) return
    if (activeLocation) {
      setLocation(activeLocation)
      setName(activeLocation.name)
      setAddress(activeLocation.address ?? "")
    }
    setLoading(false)
  }, [activeLocation, locationLoading])

  // ── Save helpers ────────────────────────────────────────────────────────────

  async function save(data: Parameters<typeof updateLocation>[1]) {
    if (!location?.id) return
    try {
      await updateLocation(location.id, data)
      toast.success("Saved")
    } catch {
      toast.error("Failed to save. Please try again.")
    }
  }

  // ── Name field ──────────────────────────────────────────────────────────────

  function handleNameBlur() {
    const trimmed = name.trim()
    if (!trimmed) {
      setErrors((e) => ({ ...e, name: "Kitchen name is required" }))
      return
    }
    if (trimmed.length > 80) {
      setErrors((e) => ({ ...e, name: "Max 80 characters" }))
      return
    }
    setErrors((e) => ({ ...e, name: undefined }))
    if (trimmed !== location?.name) {
      setLocation((prev) => prev ? { ...prev, name: trimmed } : prev)
      save({ name: trimmed })
    }
  }

  // ── Address field ───────────────────────────────────────────────────────────

  function handleAddressBlur() {
    const trimmed = address.trim()
    if (trimmed.length > 200) {
      setErrors((e) => ({ ...e, address: "Max 200 characters" }))
      return
    }
    setErrors((e) => ({ ...e, address: undefined }))
    if (trimmed !== (location?.address ?? "")) {
      setLocation((prev) => prev ? { ...prev, address: trimmed } : prev)
      save({ address: trimmed })
    }
  }

  // ── Kitchen type select ─────────────────────────────────────────────────────

  function handleTypeChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const value = e.target.value as KitchenType
    setLocation((prev) => prev ? { ...prev, type: value } : prev)
    save({ type: value })
  }

  // ── City select ─────────────────────────────────────────────────────────────

  function handleCityChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const value = e.target.value as CityCode
    const confirmed = window.confirm(
      "This won't change your existing checklists. Browse new city templates in Settings > Templates."
    )
    if (!confirmed) {
      // Reset the select back to the current value by forcing a re-render
      e.target.value = location?.cityCode ?? ""
      return
    }
    setLocation((prev) => prev ? { ...prev, cityCode: value } : prev)
    save({ cityCode: value })
  }

  // ── Timezone select ─────────────────────────────────────────────────────────

  function handleTimezoneChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const value = e.target.value
    setLocation((prev) => prev ? { ...prev, timezone: value } : prev)
    save({ timezone: value })
  }

  // ── Render ──────────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center min-h-screen">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="max-w-lg mx-auto p-4">
      {/* Header */}
      <div className="flex items-center gap-2 mb-6">
        <button
          type="button"
          onClick={() => navigate("/settings")}
          className="text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          &larr; Location
        </button>
      </div>

      <h1 className="text-xl font-semibold mb-6">Location</h1>

      <div className="flex flex-col gap-5">
        {/* Kitchen name */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="kitchen-name" className="text-sm font-medium">
            Kitchen name <span className="text-destructive">*</span>
          </label>
          <Input
            id="kitchen-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={handleNameBlur}
            placeholder="e.g., Mike's Taco Truck"
            maxLength={80}
          />
          {errors.name && (
            <p className="text-xs text-destructive">{errors.name}</p>
          )}
        </div>

        {/* Kitchen type */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="kitchen-type" className="text-sm font-medium">
            Kitchen type <span className="text-destructive">*</span>
          </label>
          <select
            id="kitchen-type"
            className={SELECT_CLASS}
            value={location?.type ?? ""}
            onChange={handleTypeChange}
          >
            {KITCHEN_TYPE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* City */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="city" className="text-sm font-medium">
            City <span className="text-destructive">*</span>
          </label>
          <select
            id="city"
            className={SELECT_CLASS}
            value={location?.cityCode ?? ""}
            onChange={handleCityChange}
          >
            {CITY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <p className="text-xs text-muted-foreground mt-1">Determines which inspection templates are available.</p>
        </div>

        {/* Address */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="address" className="text-sm font-medium">
            Address
          </label>
          <Input
            id="address"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            onBlur={handleAddressBlur}
            placeholder="Street address (optional)"
            maxLength={200}
          />
          {errors.address && (
            <p className="text-xs text-destructive">{errors.address}</p>
          )}
        </div>

        {/* Timezone */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="timezone" className="text-sm font-medium">
            Timezone <span className="text-destructive">*</span>
          </label>
          <select
            id="timezone"
            className={SELECT_CLASS}
            value={location?.timezone ?? ""}
            onChange={handleTimezoneChange}
          >
            {TIMEZONE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <p className="text-xs text-muted-foreground mt-1">Used for shift timestamps and credential expiration checks.</p>
        </div>
      </div>
    </div>
  )
}
