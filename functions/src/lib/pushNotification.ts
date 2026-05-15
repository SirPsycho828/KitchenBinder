import { getMessaging } from "firebase-admin/messaging"
import { getFirestore, FieldValue } from "firebase-admin/firestore"
import { sendSMS } from "./sms"
import type { NotificationType } from "./notificationTypes"

// Re-export for use by callers
export type { NotificationType }

interface SendNotificationOptions {
  userId: string
  title: string
  body: string
  type: NotificationType
  locationId: string
  /** Fallback phone number for SMS. If not provided, SMS fallback is skipped. */
  fallbackPhone?: string
}

export async function sendNotification(opts: SendNotificationOptions): Promise<void> {
  const { userId, title, body, type, locationId, fallbackPhone } = opts
  const db = getFirestore()

  // Try push first
  const tokensSnap = await db
    .collection("fcmTokens")
    .where("userId", "==", userId)
    .get()

  let pushSent = false

  if (!tokensSnap.empty) {
    const messaging = getMessaging()
    const tokens = tokensSnap.docs.map((d) => d.data().token as string)

    const result = await messaging.sendEachForMulticast({
      tokens,
      notification: { title, body },
      data: { type, locationId },
      webpush: {
        notification: { icon: "/pwa-192x192.png" },
      },
    })

    // Clean up invalid tokens
    result.responses.forEach((resp, i) => {
      if (!resp.success && resp.error?.code === "messaging/registration-token-not-registered") {
        // Delete stale token
        const staleDoc = tokensSnap.docs[i]
        staleDoc.ref.delete()
      }
    })

    pushSent = result.successCount > 0
  }

  // SMS fallback if push didn't work
  let smsSent = false
  if (!pushSent && fallbackPhone) {
    try {
      await sendSMS(fallbackPhone, `${title}: ${body}`)
      smsSent = true
    } catch (err) {
      console.error(`SMS fallback failed for user ${userId}:`, err)
    }
  }

  // Log the notification
  await db.collection("notificationLog").add({
    userId,
    type,
    channel: pushSent ? "push" : smsSent ? "sms" : "failed",
    success: pushSent || smsSent,
    locationId,
    createdAt: FieldValue.serverTimestamp(),
  })
}
