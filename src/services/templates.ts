import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  query,
  where,
  getDocs,
  serverTimestamp,
} from "firebase/firestore"
import { db } from "@/lib/firebase"
import type { Template, TemplateItem, KitchenType, CityCode } from "@/types"

export async function getTemplate(templateId: string) {
  const snap = await getDoc(doc(db, "templates", templateId))
  return snap.exists() ? ({ id: snap.id, ...snap.data() } as Template) : null
}

export async function getTemplatesForLocation(locationId: string) {
  const q = query(
    collection(db, "templates"),
    where("locationId", "==", locationId),
    where("isActive", "==", true)
  )
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Template)
}

export async function getSystemTemplates(cityCode: CityCode, kitchenType: KitchenType) {
  const q = query(
    collection(db, "templates"),
    where("source", "==", "system"),
    where("cityCode", "==", cityCode),
    where("kitchenType", "==", kitchenType)
  )
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Template)
}

export async function createTemplate(data: {
  locationId: string
  name: string
  items: TemplateItem[]
}) {
  const ref = doc(collection(db, "templates"))
  await setDoc(ref, {
    ...data,
    source: "custom" as const,
    kitchenType: null,
    cityCode: null,
    isActive: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  return ref.id
}

export async function updateTemplate(
  templateId: string,
  data: Partial<Pick<Template, "name" | "items" | "isActive">>
) {
  await updateDoc(doc(db, "templates", templateId), {
    ...data,
    updatedAt: serverTimestamp(),
  })
}

export async function getSystemTemplatesForOnboarding(kitchenType: KitchenType, cityCode: CityCode) {
  // Firestore doesn't support OR on different fields in a single query
  // So we run two queries: one for city-specific, one for universal (null cityCode)
  const cityQ = query(
    collection(db, "templates"),
    where("source", "==", "system"),
    where("kitchenType", "==", kitchenType),
    where("cityCode", "==", cityCode),
    where("isActive", "==", true)
  )
  const universalQ = query(
    collection(db, "templates"),
    where("source", "==", "system"),
    where("kitchenType", "==", kitchenType),
    where("cityCode", "==", null),
    where("isActive", "==", true)
  )
  const [citySnap, universalSnap] = await Promise.all([getDocs(cityQ), getDocs(universalQ)])
  const cityTemplates = citySnap.docs.map((d) => ({ id: d.id, ...d.data() }) as Template)
  const universalTemplates = universalSnap.docs.map((d) => ({ id: d.id, ...d.data() }) as Template)
  // City-specific first, then universal
  return [...cityTemplates, ...universalTemplates]
}

export async function deactivateTemplate(templateId: string) {
  await updateDoc(doc(db, "templates", templateId), {
    isActive: false,
    updatedAt: serverTimestamp(),
  })
}
