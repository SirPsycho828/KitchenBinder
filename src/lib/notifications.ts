import { getMessaging, getToken, deleteToken } from "firebase/messaging"
import { doc, setDoc, deleteDoc, serverTimestamp } from "firebase/firestore"
import { app, db } from "@/lib/firebase"

const PROMPT_DISMISSED_KEY = "kb_notification_prompt_dismissed"
const DISMISS_DURATION_MS = 7 * 24 * 60 * 60 * 1000 // 7 days

export async function requestNotificationPermission(userId: string): Promise<boolean> {
  if (!("Notification" in window)) return false
  if (Notification.permission === "denied") return false

  const permission = await Notification.requestPermission()
  if (permission !== "granted") return false

  await saveFcmToken(userId)
  return true
}

export async function saveFcmToken(userId: string) {
  const messaging = getMessaging(app)
  const token = await getToken(messaging, {
    serviceWorkerRegistration: await navigator.serviceWorker.getRegistration(),
  })

  if (token) {
    // Use token hash as document ID for idempotent writes
    const tokenHash = await hashToken(token)
    await setDoc(doc(db, "fcmTokens", tokenHash), {
      userId,
      token,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  }
}

export async function removeNotifications(userId: string) {
  void userId
  try {
    const messaging = getMessaging(app)
    const token = await getToken(messaging, {
      serviceWorkerRegistration: await navigator.serviceWorker.getRegistration(),
    })
    if (token) {
      const tokenHash = await hashToken(token)
      await deleteDoc(doc(db, "fcmTokens", tokenHash))
      await deleteToken(messaging)
    }
  } catch {
    // Token already deleted or messaging not available
  }
}

export function isNotificationEnabled(): boolean {
  return "Notification" in window && Notification.permission === "granted"
}

export function shouldShowNotificationPrompt(): boolean {
  if (!("Notification" in window)) return false
  if (Notification.permission !== "default") return false

  const dismissed = localStorage.getItem(PROMPT_DISMISSED_KEY)
  if (dismissed) {
    const dismissedAt = parseInt(dismissed, 10)
    if (Date.now() - dismissedAt < DISMISS_DURATION_MS) return false
  }
  return true
}

export function dismissNotificationPrompt() {
  localStorage.setItem(PROMPT_DISMISSED_KEY, Date.now().toString())
}

async function hashToken(token: string): Promise<string> {
  const encoder = new TextEncoder()
  const data = encoder.encode(token)
  const hashBuffer = await crypto.subtle.digest("SHA-256", data)
  const hashArray = Array.from(new Uint8Array(hashBuffer))
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("")
}
