import { onSchedule } from "firebase-functions/v2/scheduler"
import { getFirestore, FieldValue } from "firebase-admin/firestore"
import { getApps, initializeApp } from "firebase-admin/app"
import { sendNotification } from "./lib/pushNotification"

if (getApps().length === 0) initializeApp()

const db = getFirestore()

export const checkShiftNotOpened = onSchedule(
  { schedule: "every 15 minutes", timeZone: "UTC" },
  async () => {
    const now = new Date()

    // Get all locations with expectedShiftTime configured
    const locSnap = await db
      .collection("locations")
      .where("expectedShiftTime", "!=", null)
      .get()

    for (const locDoc of locSnap.docs) {
      const data = locDoc.data()
      const locationId = locDoc.id
      const expectedTime: string = data.expectedShiftTime // "07:00"
      const timezone: string = data.timezone || "America/Chicago"
      const ownerId: string | undefined = data.ownerId
      const activeShiftId: string | null = data.activeShiftId

      if (!ownerId || !expectedTime) continue

      // Check if we're past the expected time + 30 min grace
      const localTimeStr = now.toLocaleString("en-US", {
        timeZone: timezone,
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      })
      const [nowHour, nowMin] = localTimeStr.split(":").map(Number)
      const [expHour, expMin] = expectedTime.split(":").map(Number)

      const nowMinutes = nowHour * 60 + nowMin
      const expMinutes = expHour * 60 + expMin + 30 // 30 min grace

      // Only alert if we're past grace period but within 2 hours of expected time
      if (nowMinutes < expMinutes || nowMinutes > expMinutes + 90) continue

      // Skip if shift is already active
      if (activeShiftId) continue

      // Check dedup — don't alert twice on the same day
      const today = now.toLocaleDateString("en-CA", { timeZone: timezone }) // YYYY-MM-DD
      const alertId = `${locationId}_${today}`
      const alertDoc = await db.collection("shiftAlerts").doc(alertId).get()
      if (alertDoc.exists) continue

      // Write dedup marker
      await db.collection("shiftAlerts").doc(alertId).set({
        locationId,
        date: today,
        createdAt: FieldValue.serverTimestamp(),
      })

      // Send notification to owner
      const locationName = data.name || "your kitchen"
      await sendNotification({
        userId: ownerId,
        title: "Shift Not Opened",
        body: `No shift has been opened at ${locationName} today. Expected by ${expectedTime}.`,
        type: "shift_not_opened",
        locationId,
      })
    }
  }
)
