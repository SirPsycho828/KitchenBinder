import { onSchedule } from "firebase-functions/v2/scheduler"
import { getFirestore, Timestamp } from "firebase-admin/firestore"
import { getApps, initializeApp } from "firebase-admin/app"
import { sendSMS } from "./lib/sms"

if (getApps().length === 0) initializeApp()

const db = getFirestore()

const LABELS: Record<string, string> = {
  food_handler: "Food Handler Card",
  servsafe: "ServSafe Certificate",
  business_license: "Business License",
  health_permit: "Health Permit",
  other: "Other",
}

type AlertTier = "expired" | "7d" | "14d" | "30d" | "60d"

function getTier(daysUntilExpiry: number): AlertTier | null {
  if (daysUntilExpiry < 0) return "expired"
  if (daysUntilExpiry <= 7) return "7d"
  if (daysUntilExpiry <= 14) return "14d"
  if (daysUntilExpiry <= 30) return "30d"
  if (daysUntilExpiry <= 60) return "60d"
  return null
}

function formatDate(ts: Timestamp): string {
  const date = ts.toDate()
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

function computeStatus(daysUntilExpiry: number): string {
  if (daysUntilExpiry < 0) return "expired"
  if (daysUntilExpiry <= 30) return "expiring_soon"
  return "valid"
}

export const checkCredentialExpiry = onSchedule(
  { schedule: "every day 08:00", timeZone: "UTC" },
  async () => {
    const now = Date.now()
    const credSnap = await db.collection("credentials").get()

    // Process in batches of 50
    const docs = credSnap.docs
    for (let i = 0; i < docs.length; i += 50) {
      const batch = docs.slice(i, i + 50)
      await Promise.all(
        batch.map(async (doc) => {
          const data = doc.data()
          const credId = doc.id

          const expiresAt: Timestamp | undefined = data.expiresAt
          if (!expiresAt) return

          const expiresMs = expiresAt.toMillis()
          const daysUntilExpiry = (expiresMs - now) / (1000 * 60 * 60 * 24)

          const currentTier = getTier(daysUntilExpiry)
          if (currentTier === null) return
          if (currentTier === data.lastAlertSent) return

          const daysRounded = Math.ceil(daysUntilExpiry)
          const expirationDate = formatDate(expiresAt)

          const typeLabel =
            data.type === "other" && data.customLabel
              ? data.customLabel
              : LABELS[data.type] || data.type

          // Look up credential holder
          const holderId: string | undefined = data.userId
          if (!holderId) {
            console.warn(`Credential ${credId}: missing userId, skipping`)
            return
          }

          const holderDoc = await db.collection("users").doc(holderId).get()
          if (!holderDoc.exists) {
            console.warn(`Credential ${credId}: holder user ${holderId} not found, skipping`)
            return
          }
          const holderData = holderDoc.data()!
          const holderPhone: string | undefined = holderData.phone
          const holderName: string = holderData.displayName || holderData.name || "Staff"

          // Look up location owner
          const locationId: string | undefined = data.locationId
          let ownerPhone: string | undefined
          if (locationId) {
            const locationDoc = await db.collection("locations").doc(locationId).get()
            if (locationDoc.exists) {
              const ownerId: string | undefined = locationDoc.data()?.ownerId
              if (ownerId && ownerId !== holderId) {
                const ownerDoc = await db.collection("users").doc(ownerId).get()
                if (ownerDoc.exists) {
                  ownerPhone = ownerDoc.data()?.phone
                }
              }
            }
          }

          // Build messages
          let holderMsg: string
          let ownerMsg: string | undefined

          if (currentTier === "expired") {
            holderMsg = `KitchenBinder: Your ${typeLabel} expired on ${expirationDate}. You cannot open shifts until it is renewed.`
            if (ownerPhone) {
              ownerMsg = `KitchenBinder: ${holderName}'s ${typeLabel} expired on ${expirationDate}. An override is required for them to open shifts.`
            }
          } else {
            holderMsg = `KitchenBinder: Your ${typeLabel} expires in ${daysRounded} days (${expirationDate}). Renew soon to stay shift-ready.`
            if (ownerPhone) {
              ownerMsg = `KitchenBinder: ${holderName}'s ${typeLabel} expires in ${daysRounded} days (${expirationDate}).`
            }
          }

          // Send SMS — if any send fails, log and skip updating lastAlertSent
          try {
            if (holderPhone) {
              await sendSMS(holderPhone, holderMsg)
            }
            if (ownerPhone && ownerMsg) {
              await sendSMS(ownerPhone, ownerMsg)
            }
          } catch (err) {
            console.error(`Credential ${credId}: SMS send failed`, err)
            return // do NOT update lastAlertSent so it retries next day
          }

          // Update credential doc
          const newStatus = computeStatus(daysUntilExpiry)
          await db.collection("credentials").doc(credId).update({
            lastAlertSent: currentTier,
            status: newStatus,
          })
        })
      )
    }
  }
)
