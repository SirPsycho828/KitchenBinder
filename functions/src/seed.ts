import * as admin from "firebase-admin"
import * as fs from "fs"
import * as path from "path"

// Initialize with Application Default Credentials
admin.initializeApp({ projectId: "kitchenbinder" })
const db = admin.firestore()

interface TemplateItem {
  label: string
  type: "checklist" | "temperature" | "cleaning"
  required: boolean
  unit: "F" | "C" | null
  minValue: number | null
  maxValue: number | null
}

interface TemplateDefinition {
  templateCode: string
  name: string
  cityCode: string | null
  kitchenTypes: string[]
  items: TemplateItem[]
}

async function seed() {
  const templatesDir = path.resolve(__dirname, "../../templates/system")
  const files = fs.readdirSync(templatesDir).filter((f) => f.endsWith(".json"))

  let created = 0
  let updated = 0
  let unchanged = 0

  for (const file of files) {
    const raw = fs.readFileSync(path.join(templatesDir, file), "utf-8")
    const definitions: TemplateDefinition[] = JSON.parse(raw)

    for (const def of definitions) {
      for (const kitchenType of def.kitchenTypes) {
        // Stable document ID for idempotent seeding
        const docId = `system_${def.templateCode}_${kitchenType}`

        // Add sortOrder to each item based on array position
        const items = def.items.map((item, i) => ({
          ...item,
          sortOrder: i,
        }))

        const docRef = db.collection("templates").doc(docId)
        const existing = await docRef.get()

        const data = {
          locationId: null,
          name: def.name,
          source: "system" as const,
          kitchenType,
          cityCode: def.cityCode,
          items,
          isActive: true,
        }

        if (!existing.exists) {
          await docRef.set({
            ...data,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
          })
          created++
          console.log(`  Created: ${docId}`)
        } else {
          // Check if content changed
          const existingData = existing.data()!
          const existingItems = JSON.stringify(existingData.items)
          const newItems = JSON.stringify(items)

          if (
            existingData.name !== data.name ||
            existingItems !== newItems ||
            existingData.cityCode !== data.cityCode
          ) {
            await docRef.update({
              name: data.name,
              items: data.items,
              cityCode: data.cityCode,
              updatedAt: admin.firestore.FieldValue.serverTimestamp(),
            })
            updated++
            console.log(`  Updated: ${docId}`)
          } else {
            unchanged++
          }
        }
      }
    }
  }

  console.log(`\nSeed complete: ${created} created, ${updated} updated, ${unchanged} unchanged`)
  process.exit(0)
}

seed().catch((err) => {
  console.error("Seed failed:", err)
  process.exit(1)
})
