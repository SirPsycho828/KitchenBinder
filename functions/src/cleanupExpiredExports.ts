import { onSchedule } from "firebase-functions/v2/scheduler"
import { getStorage } from "firebase-admin/storage"

export const cleanupExpiredExports = onSchedule(
  { schedule: "every day 02:00", timeZone: "UTC" },
  async () => {
    const bucket = getStorage().bucket()
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)

    // List all files under locations/*/exports/
    const [files] = await bucket.getFiles({ prefix: "locations/" })

    let deleted = 0
    for (const file of files) {
      // Only target export PDFs
      if (!file.name.includes("/exports/")) continue

      const [metadata] = await file.getMetadata()
      const created = new Date(metadata.timeCreated as string)
      if (created < sevenDaysAgo) {
        await file.delete()
        deleted++
      }
    }

    console.log(`cleanupExpiredExports: deleted ${deleted} expired PDF exports`)
  }
)
