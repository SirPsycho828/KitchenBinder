import { useState, useEffect, type FormEvent } from "react"
import { useNavigate } from "react-router"
import { type ConfirmationResult } from "firebase/auth"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useAuth } from "@/hooks/useAuth"
import { motion, AnimatePresence } from "framer-motion"
import { ArrowLeft } from "lucide-react"

type Step = "choose" | "phone" | "code" | "email" | "email-sent" | "email-confirm"

export function LoginPage() {
  const { firebaseUser, user, loading: authLoading, sendVerificationCode, confirmCode, signInWithGoogle, sendEmailSignInLink, completeEmailLinkSignIn, pendingEmailLink } = useAuth()
  const navigate = useNavigate()
  const [step, setStep] = useState<Step>(pendingEmailLink ? "email-confirm" : "choose")
  const [phone, setPhone] = useState("")
  const [email, setEmail] = useState("")
  const [code, setCode] = useState("")
  const [confirmation, setConfirmation] = useState<ConfirmationResult | null>(null)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const [resendCount, setResendCount] = useState(0)

  // Redirect when auth succeeds (Google redirect, email link, phone)
  useEffect(() => {
    if (authLoading) return
    if (firebaseUser && user) {
      navigate("/shift", { replace: true })
    } else if (firebaseUser && !user) {
      navigate("/onboarding", { replace: true })
    }
  }, [firebaseUser, user, authLoading, navigate])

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

  async function handleGoogleSignIn() {
    setError("")
    setLoading(true)
    try {
      await signInWithGoogle()
    } catch {
      setError("Google sign-in failed. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  async function handleSendEmailLink(e: FormEvent) {
    e.preventDefault()
    if (!email || !email.includes("@")) {
      setError("Enter a valid email address")
      return
    }
    setError("")
    setLoading(true)
    try {
      await sendEmailSignInLink(email)
      setStep("email-sent")
    } catch {
      setError("Failed to send sign-in link. Please try again.")
    } finally {
      setLoading(false)
    }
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
    } catch {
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

  async function handleCompleteEmailLink(e: FormEvent) {
    e.preventDefault()
    if (!email || !email.includes("@")) {
      setError("Enter the email address you used to request the sign-in link")
      return
    }
    setError("")
    setLoading(true)
    try {
      await completeEmailLinkSignIn(email)
    } catch {
      setError("Sign-in failed. The link may have expired — try sending a new one.")
    } finally {
      setLoading(false)
    }
  }

  // Show spinner while auth state is resolving
  if (authLoading || firebaseUser) {
    return (
      <div className="h-dvh flex items-center justify-center bg-background">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    )
  }

  const stepTitle: Record<Step, string> = {
    choose: "Sign in to your kitchen",
    phone: "Enter your phone number",
    code: "Enter verification code",
    email: "Enter your email",
    "email-sent": "Check your inbox",
    "email-confirm": "Confirm your email",
  }

  return (
    <div className="min-h-dvh flex flex-col bg-background">
      {/* Brand header with warm photo */}
      <div className="relative pt-16 pb-10 text-center">
        <div className="absolute inset-0">
          <img
            src="/images/auth-bg.jpg"
            alt=""
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-primary/70 via-primary/50 to-background" />
        </div>
        <div className="relative">
          <h1 className="font-heading text-3xl text-white font-semibold">
            KitchenBinder
          </h1>
          <p className="text-white/70 text-sm mt-1">
            Compliance, crafted
          </p>
        </div>
      </div>

      {/* Auth card */}
      <div className="flex-1 px-6 pt-6 pb-12">
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.2 }}
            className="max-w-sm mx-auto"
          >
            <h2 className="font-heading text-2xl text-foreground font-semibold mb-6">
              {stepTitle[step]}
            </h2>

            {step === "choose" && (
              <div className="space-y-3">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full h-12 gap-2 rounded-[6px] border-border text-foreground font-medium"
                  onClick={handleGoogleSignIn}
                  disabled={loading}
                >
                  <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                  </svg>
                  {loading ? "Signing in..." : "Continue with Google"}
                </Button>

                <div className="relative py-2">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t border-border" />
                  </div>
                  <div className="relative flex justify-center text-xs">
                    <span className="bg-background px-3 text-muted-foreground">or</span>
                  </div>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  className="w-full h-12 rounded-[6px] border-border text-foreground font-medium"
                  onClick={() => { setStep("email"); setError("") }}
                >
                  Continue with Email
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  className="w-full h-12 rounded-[6px] border-border text-foreground font-medium"
                  onClick={() => { setStep("phone"); setError("") }}
                >
                  Continue with Phone
                </Button>

                {error && <p className="text-sm text-destructive text-center mt-2">{error}</p>}
              </div>
            )}

            {step === "phone" && (
              <form onSubmit={handleSendCode} className="space-y-4">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground shrink-0 font-medium">+1</span>
                  <Input
                    type="tel"
                    placeholder="(555) 123-4567"
                    value={formatPhoneForDisplay(phone)}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                    className="text-base h-12 rounded-[6px]"
                    autoFocus
                  />
                </div>
                {error && <p className="text-sm text-destructive">{error}</p>}
                <Button type="submit" className="w-full h-12 rounded-[6px] bg-primary text-primary-foreground font-semibold" disabled={loading}>
                  {loading ? "Sending..." : "Send Code"}
                </Button>
                <button
                  type="button"
                  onClick={() => { setStep("choose"); setError("") }}
                  className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back
                </button>
              </form>
            )}

            {step === "code" && (
              <form onSubmit={handleVerifyCode} className="space-y-4">
                <p className="text-sm text-muted-foreground mb-2">
                  Sent to +1 {formatPhoneForDisplay(phone)}
                </p>
                <Input
                  type="text"
                  inputMode="numeric"
                  placeholder="000000"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  className="text-base text-center tracking-[0.3em] h-12 rounded-[6px] font-mono"
                  maxLength={6}
                  autoFocus
                />
                {error && <p className="text-sm text-destructive">{error}</p>}
                <Button type="submit" className="w-full h-12 rounded-[6px] bg-primary text-primary-foreground font-semibold" disabled={loading}>
                  {loading ? "Verifying..." : "Verify Code"}
                </Button>
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => { setStep("phone"); setCode(""); setError("") }}
                    className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" /> Change number
                  </button>
                  <button
                    type="button"
                    onClick={handleResend}
                    className="text-sm text-primary hover:underline font-medium"
                    disabled={loading}
                  >
                    Resend
                  </button>
                </div>
              </form>
            )}

            {step === "email" && (
              <form onSubmit={handleSendEmailLink} className="space-y-4">
                <Input
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="text-base h-12 rounded-[6px]"
                  autoFocus
                />
                {error && <p className="text-sm text-destructive">{error}</p>}
                <Button type="submit" className="w-full h-12 rounded-[6px] bg-primary text-primary-foreground font-semibold" disabled={loading}>
                  {loading ? "Sending..." : "Send Sign-in Link"}
                </Button>
                <button
                  type="button"
                  onClick={() => { setStep("choose"); setError("") }}
                  className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back
                </button>
              </form>
            )}

            {step === "email-sent" && (
              <div className="space-y-4">
                <div className="bg-success/10 border border-success/20 rounded-[6px] p-4">
                  <p className="text-sm text-foreground">
                    We sent a sign-in link to <span className="font-semibold">{email}</span>.
                    Click the link in the email to sign in.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => { setStep("email"); setError("") }}
                  className="text-sm text-primary hover:underline font-medium"
                >
                  Use a different email
                </button>
                <div>
                  <button
                    type="button"
                    onClick={() => { setStep("choose"); setError("") }}
                    className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" /> Back
                  </button>
                </div>
              </div>
            )}

            {step === "email-confirm" && (
              <form onSubmit={handleCompleteEmailLink} className="space-y-4">
                <div className="bg-primary/10 border border-primary/20 rounded-[6px] p-4">
                  <p className="text-sm text-foreground">
                    To complete sign-in, enter the email address you used to request the link.
                  </p>
                </div>
                <Input
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="text-base h-12 rounded-[6px]"
                  autoFocus
                />
                {error && <p className="text-sm text-destructive">{error}</p>}
                <Button type="submit" className="w-full h-12 rounded-[6px] bg-primary text-primary-foreground font-semibold" disabled={loading}>
                  {loading ? "Signing in..." : "Complete Sign-in"}
                </Button>
                <button
                  type="button"
                  onClick={() => { setStep("choose"); setError("") }}
                  className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back
                </button>
              </form>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}
