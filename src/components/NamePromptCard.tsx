import { useState } from "react"
import { toast } from "sonner"
import { useAuth } from "@/hooks/useAuth"
import { useLocation } from "@/hooks/useLocation"
import { updateLocation } from "@/services/locations"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

const DISMISS_KEY = "namePromptDismissed"

export function NamePromptCard() {
  const { user } = useAuth()
  const { activeLocation } = useLocation()
  const [dismissed, setDismissed] = useState(
    () => localStorage.getItem(DISMISS_KEY) === "true"
  )
  const [name, setName] = useState("")
  const [saving, setSaving] = useState(false)

  if (dismissed || !activeLocation?.id) return null

  async function handleSave() {
    const trimmed = name.trim()
    if (!trimmed || trimmed.length > 80) return
    setSaving(true)
    try {
      await updateLocation(activeLocation!.id, { name: trimmed })
      toast.success("Saved")
      setDismissed(true)
    } catch {
      toast.error("Failed to save")
    } finally {
      setSaving(false)
    }
  }

  function handleDismiss() {
    localStorage.setItem(DISMISS_KEY, "true")
    setDismissed(true)
  }

  return (
    <Card className="mx-4 mt-4">
      <CardContent className="pt-4 space-y-3">
        <div className="flex items-start justify-between">
          <div>
            <p className="font-medium text-sm">Name your kitchen</p>
            <p className="text-xs text-neutral-500">
              Add a name so your team knows which location this is.
            </p>
          </div>
          <button
            onClick={handleDismiss}
            className="text-neutral-400 hover:text-neutral-600 text-lg leading-none"
            aria-label="Dismiss"
          >
            &times;
          </button>
        </div>
        <Input
          placeholder="Kitchen name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={80}
        />
        <Button
          onClick={handleSave}
          disabled={!name.trim() || saving}
          size="sm"
          className="w-full"
        >
          {saving ? "Saving..." : "Save"}
        </Button>
      </CardContent>
    </Card>
  )
}
