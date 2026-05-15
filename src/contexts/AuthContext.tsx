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
  signOut as firebaseSignOut,
  RecaptchaVerifier,
  type ConfirmationResult,
  type User as FirebaseUser,
} from "firebase/auth"
import { auth } from "@/lib/firebase"
import { getUser, createUser, updateLastActive } from "@/services/users"
import { findPendingInvite, claimInvite } from "@/services/staffInvites"
import type { User } from "@/types"

interface AuthState {
  firebaseUser: FirebaseUser | null
  user: User | null
  loading: boolean
}

interface AuthContextValue extends AuthState {
  sendVerificationCode: (phone: string) => Promise<ConfirmationResult>
  confirmCode: (confirmation: ConfirmationResult, code: string) => Promise<void>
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
          // New user - check for staff invite
          const phone = firebaseUser.phoneNumber ?? ""
          const invite = await findPendingInvite(phone)

          if (invite) {
            // Staff signup via invite
            await createUser(firebaseUser.uid, {
              phone,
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
    // Create invisible reCAPTCHA verifier
    const verifier = new RecaptchaVerifier(auth, "recaptcha-container", {
      size: "invisible",
    })
    const confirmation = await signInWithPhoneNumber(auth, phone, verifier)
    return confirmation
  }, [])

  const confirmCode = useCallback(
    async (confirmation: ConfirmationResult, code: string) => {
      await confirmation.confirm(code)
      // onAuthStateChanged will fire and load/create user doc
    },
    []
  )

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
      value={{ ...state, sendVerificationCode, confirmCode, signOut, refreshUser }}
    >
      {children}
      <div id="recaptcha-container" />
    </AuthContext.Provider>
  )
}
