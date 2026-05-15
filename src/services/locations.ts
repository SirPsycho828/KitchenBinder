import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  serverTimestamp,
  documentId,
  query,
  where,
  getDocs,
} from "firebase/firestore"
import { db } from "@/lib/firebase"
import type { Location, KitchenType, CityCode } from "@/types"

export async function getLocation(locationId: string) {
  const snap = await getDoc(doc(db, "locations", locationId))
  return snap.exists() ? ({ id: snap.id, ...snap.data() } as Location) : null
}

export async function getLocationsById(locationIds: string[]) {
  if (locationIds.length === 0) return []
  // Firestore `in` queries support max 30 values — fine for our 20-location limit
  const q = query(
    collection(db, "locations"),
    where(documentId(), "in", locationIds)
  )
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Location)
}

export async function createLocation(data: {
  ownerId: string
  name: string
  type: KitchenType
  cityCode: CityCode
  address: string
  timezone: string
}) {
  const ref = doc(collection(db, "locations"))
  await setDoc(ref, {
    ...data,
    expectedShiftTime: null,
    activeShiftId: null,
    createdAt: serverTimestamp(),
  })
  return ref.id
}

export async function updateLocation(
  locationId: string,
  data: Partial<
    Pick<Location, "name" | "type" | "cityCode" | "address" | "timezone" | "activeShiftId" | "expectedShiftTime">
  >
) {
  await updateDoc(doc(db, "locations", locationId), data)
}
