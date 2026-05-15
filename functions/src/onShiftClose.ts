import { onDocumentUpdated } from "firebase-functions/v2/firestore"
import { getFirestore } from "firebase-admin/firestore"
import { getApps, initializeApp } from "firebase-admin/app"
import { sendNotification } from "./lib/pushNotification"

if (getApps().length === 0) initializeApp()

const db = getFirestore()

export const onShiftClose = onDocumentUpdated(
  "locations/{locationId}/shifts/{shiftId}",
  async (event) => {
    const before = event.data?.before.data()
    const after = event.data?.after.data()

    if (!before || !after) return
    // Only trigger when status changes from "open" to "closed"
    if (before.status !== "open" || after.status !== "closed") return

    const locationId = event.params.locationId
    const shiftId = event.params.shiftId

    // Read all log entries for this shift
    const entriesSnap = await db
      .collection("locations")
      .doc(locationId)
      .collection("shifts")
      .doc(shiftId)
      .collection("logEntries")
      .get()

    let totalItems = 0
    let completedItems = 0
    let flaggedItems = 0
    let photoCount = 0

    entriesSnap.forEach((doc) => {
      const data = doc.data()
      totalItems++
      if (data.completed) completedItems++
      if (data.flagged) flaggedItems++
      if (Array.isArray(data.photoIds)) photoCount += data.photoIds.length
    })

    // Write summary back to the shift document
    await db
      .collection("locations")
      .doc(locationId)
      .collection("shifts")
      .doc(shiftId)
      .update({
        summary: { totalItems, completedItems, flaggedItems, photoCount },
      })

    // Notify location owner
    const locationDoc = await db.collection("locations").doc(locationId).get()
    const ownerId = locationDoc.data()?.ownerId as string | undefined
    if (ownerId) {
      const templateName = after.templateSnapshot?.name ?? "Shift"
      const completionPct = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0

      await sendNotification({
        userId: ownerId,
        title: "Shift Closed",
        body: `${templateName} at ${locationDoc.data()?.name || "your kitchen"}: ${completionPct}% complete, ${flaggedItems} flagged, ${photoCount} photos`,
        type: "shift_closed_summary",
        locationId,
      })
    }
  }
)
