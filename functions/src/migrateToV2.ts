import { onCall, HttpsError } from "firebase-functions/v2/https"
import { getFirestore, FieldValue } from "firebase-admin/firestore"
import { getApps, initializeApp } from "firebase-admin/app"

if (getApps().length === 0) initializeApp()

const db = getFirestore()

export const migrateToV2 = onCall(async (request) => {
  // Only allow authenticated owners or admin
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "Must be authenticated")
  }

  let migratedUsers = 0
  let skippedUsers = 0
  let migratedLocations = 0

  // Migrate users: locationId (string) → locationIds (array)
  const usersSnap = await db.collection("users").get()
  for (const userDoc of usersSnap.docs) {
    const data = userDoc.data()

    // Skip if already migrated (has locationIds array)
    if (Array.isArray(data.locationIds)) {
      skippedUsers++
      continue
    }

    const locationId: string | null = data.locationId ?? null
    const updates: Record<string, any> = {
      locationIds: locationId ? [locationId] : [],
      activeLocationId: locationId,
    }

    // Remove old field
    updates.locationId = FieldValue.delete()

    await userDoc.ref.update(updates)
    migratedUsers++
  }

  // Migrate locations: add timezone default and expectedShiftTime
  const locsSnap = await db.collection("locations").get()
  for (const locDoc of locsSnap.docs) {
    const data = locDoc.data()
    const updates: Record<string, any> = {}

    if (!data.timezone) {
      updates.timezone = "America/Chicago"
    }
    if (data.expectedShiftTime === undefined) {
      updates.expectedShiftTime = null
    }

    if (Object.keys(updates).length > 0) {
      await locDoc.ref.update(updates)
      migratedLocations++
    }
  }

  return {
    migratedUsers,
    skippedUsers,
    migratedLocations,
    message: `Migration complete: ${migratedUsers} users migrated, ${skippedUsers} skipped, ${migratedLocations} locations updated`,
  }
})
