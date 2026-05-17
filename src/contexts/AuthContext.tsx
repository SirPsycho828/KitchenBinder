import {
  createContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from "react"
import {
  onAuthStateChanged,
  signInWithPhoneNumber,
  signInWithRedirect,
  getRedirectResult,
  signOut as firebaseSignOut,
  sendSignInLinkToEmail,
  isSignInWithEmailLink,
  signInWithEmailLink,
  GoogleAuthProvider,
  RecaptchaVerifier,
  type ConfirmationResult,
  type User as FirebaseUser,
} from "firebase/auth"
import { auth } from "@/lib/firebase"
import { getUser, createUser, updateLastActive } from "@/services/users"
import { findPendingInvite, claimInvite } from "@/services/staffInvites"
import type { User } from "@/types"

const EMAIL_LINK_KEY = "emailForSignIn"

interface AuthState {
  firebaseUser: FirebaseUser | null
  user: User | null
  loading: boolean
}

interface AuthContextValue extends AuthState {
  sendVerificationCode: (phone: string) => Promise<ConfirmationResult>
  confirmCode: (confirmation: ConfirmationResult, code: string) => Promise<void>
  signInWithGoogle: () => Promise<void>
  sendEmailSignInLink: (email: string) => Promise<void>
  completeEmailLinkSignIn: (email: string) => Promise<void>
  pendingEmailLink: boolean
  signOut: () => Promise<void>
  refreshUser: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    firebaseUser: null,
    user: null,
    loading: true,
  })

  const [pendingEmailLink, setPendingEmailLink] = useState(false)

  // Complete email link sign-in if returning from a magic link
  useEffect(() => {
    if (isSignInWithEmailLink(auth, window.location.href)) {
      const email = window.localStorage.getItem(EMAIL_LINK_KEY)
      if (email) {
        signInWithEmailLink(auth, email, window.location.href)
          .then(() => {
            window.localStorage.removeItem(EMAIL_LINK_KEY)
            window.history.replaceState(null, "", window.location.pathname)
          })
          .catch(() => {
            // If auto-sign-in fails, let user re-enter email
            setPendingEmailLink(true)
          })
      } else {
        // No email in localStorage (different browser/tab) — prompt user
        setPendingEmailLink(true)
      }
    }
    // Process Google redirect result (fires onAuthStateChanged on success)
    getRedirectResult(auth).catch(() => {})
  }, [])

  // Load user document when Firebase auth state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setState({ firebaseUser: null, user: null, loading: false })
        return
      }

      try {
        let user = await getUser(firebaseUser.uid)

        if (!user) {
          // New user - check for staff invite by phone or email
          const phone = firebaseUser.phoneNumber ?? ""
          const email = firebaseUser.email ?? ""
          const invite = phone ? await findPendingInvite(phone) : null

          if (invite) {
            // Staff signup via invite
            await createUser(firebaseUser.uid, {
              phone,
              email,
              displayName: invite.displayName,
              role: "staff",
              locationIds: [invite.locationId],
              activeLocationId: invite.locationId,
            })
            await claimInvite(invite.id)
          }
          // If no invite, user doc will be created during onboarding (owner flow)
          user = await getUser(firebaseUser.uid)
        } else {
          await updateLastActive(firebaseUser.uid)
        }

        setState({ firebaseUser, user, loading: false })
      } catch {
        setState({ firebaseUser, user: null, loading: false })
      }
    })

    return unsubscribe
  }, [])

  const sendVerificationCode = useCallback(async (phone: string) => {
    const verifier = new RecaptchaVerifier(auth, "recaptcha-container", {
      size: "invisible",
    })
    const confirmation = await signInWithPhoneNumber(auth, phone, verifier)
    return confirmation
  }, [])

  const confirmCode = useCallback(
    async (confirmation: ConfirmationResult, code: string) => {
      await confirmation.confirm(code)
    },
    []
  )

  const signInWithGoogle = useCallback(async () => {
    const provider = new GoogleAuthProvider()
    await signInWithRedirect(auth, provider)
  }, [])

  const sendEmailSignInLink = useCallback(async (email: string) => {
    const actionCodeSettings = {
      url: window.location.origin + "/login",
      handleCodeInApp: true,
    }
    await sendSignInLinkToEmail(auth, email, actionCodeSettings)
    window.localStorage.setItem(EMAIL_LINK_KEY, email)
  }, [])

  const completeEmailLinkSignIn = useCallback(async (email: string) => {
    await signInWithEmailLink(auth, email, window.location.href)
    window.localStorage.removeItem(EMAIL_LINK_KEY)
    window.history.replaceState(null, "", window.location.pathname)
    setPendingEmailLink(false)
  }, [])

  const signOut = useCallback(async () => {
    await firebaseSignOut(auth)
  }, [])

  const refreshUser = useCallback(async () => {
    if (!state.firebaseUser) return
    const user = await getUser(state.firebaseUser.uid)
    setState((prev) => ({ ...prev, user }))
  }, [state.firebaseUser])

  return (
    <AuthContext.Provider
      value={{
        ...state,
        sendVerificationCode,
        confirmCode,
        signInWithGoogle,
        sendEmailSignInLink,
        completeEmailLinkSignIn,
        pendingEmailLink,
        signOut,
        refreshUser,
      }}
    >
      {children}
      <div id="recaptcha-container" />
    </AuthContext.Provider>
  )
}
