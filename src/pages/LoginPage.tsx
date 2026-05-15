import { useState, type FormEvent } from "react"
import { type ConfirmationResult } from "firebase/auth"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useAuth } from "@/hooks/useAuth"

type Step = "phone" | "code"

export function LoginPage() {
  const { sendVerificationCode, confirmCode } = useAuth()
  const [step, setStep] = useState<Step>("phone")
  const [phone, setPhone] = useState("")
  const [code, setCode] = useState("")
  const [confirmation, setConfirmation] = useState<ConfirmationResult | null>(null)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const [resendCount, setResendCount] = useState(0)

  function formatPhoneForDisplay(value: string) {
    const digits = value.replace(/\D/g, "")
    if (digits.length <= 3) return digits
    if (digits.length <= 6) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6, 10)}`
  }

  function toE164(value: string) {
    const digits = value.replace(/\D/g, "")
    return `+1${digits}`
  }

  async function handleSendCode(e: FormEvent) {
    e.preventDefault()
    const digits = phone.replace(/\D/g, "")
    if (digits.length !== 10) {
      setError("Enter a valid 10-digit US phone number")
      return
    }
    setError("")
    setLoading(true)
    try {
      const result = await sendVerificationCode(toE164(phone))
      setConfirmation(result)
      setStep("code")
    } catch (err) {
      setError("Failed to send verification code. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  async function handleVerifyCode(e: FormEvent) {
    e.preventDefault()
    if (!confirmation) return
    if (code.length !== 6) {
      setError("Enter the 6-digit code")
      return
    }
    setError("")
    setLoading(true)
    try {
      await confirmCode(confirmation, code)
      // Auth state change will redirect automatically
    } catch {
      setError("Invalid code. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  async function handleResend() {
    if (resendCount >= 3) {
      setError("Maximum resend attempts reached. Please try again later.")
      return
    }
    setResendCount((c) => c + 1)
    setLoading(true)
    try {
      const result = await sendVerificationCode(toE164(phone))
      setConfirmation(result)
      setError("")
    } catch {
      setError("Failed to resend code.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-dvh flex items-center justify-center px-4 bg-neutral-50">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <CardTitle className="text-xl font-semibold text-primary">
            KitchenBinder
          </CardTitle>
          <p className="text-sm text-neutral-600 mt-1">
            {step === "phone"
              ? "Enter your phone number to get started"
              : "Enter the verification code we sent"}
          </p>
        </CardHeader>
        <CardContent>
          {step === "phone" ? (
            <form onSubmit={handleSendCode} className="space-y-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-neutral-600 shrink-0">+1</span>
                  <Input
                    type="tel"
                    placeholder="(555) 123-4567"
                    value={formatPhoneForDisplay(phone)}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                    className="text-base"
                    autoFocus
                  />
                </div>
              </div>
              {error && <p className="text-sm text-error">{error}</p>}
              <Button type="submit" className="w-full h-12" disabled={loading}>
                {loading ? "Sending..." : "Send Code"}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleVerifyCode} className="space-y-4">
              <Input
                type="text"
                inputMode="numeric"
                placeholder="123456"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                className="text-base text-center tracking-widest"
                maxLength={6}
                autoFocus
              />
              {error && <p className="text-sm text-error">{error}</p>}
              <Button type="submit" className="w-full h-12" disabled={loading}>
                {loading ? "Verifying..." : "Verify Code"}
              </Button>
              <div className="text-center">
                <button
                  type="button"
                  onClick={handleResend}
                  className="text-sm text-primary hover:underline"
                  disabled={loading}
                >
                  Didn't get a code? Resend
                </button>
              </div>
              <div className="text-center">
                <button
                  type="button"
                  onClick={() => {
                    setStep("phone")
                    setCode("")
                    setError("")
                  }}
                  className="text-sm text-neutral-600 hover:underline"
                >
                  Change phone number
                </button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
