import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  serverTimestamp,
} from "firebase/firestore"
import { db } from "@/lib/firebase"
import type { Location, KitchenType, CityCode } from "@/types"

export async function getLocation(locationId: string) {
  const snap = await getDoc(doc(db, "locations", locationId))
  return snap.exists() ? ({ id: snap.id, ...snap.data() } as Location) : null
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
    activeShiftId: null,
    createdAt: serverTimestamp(),
  })
  return ref.id
}

export async function updateLocation(
  locationId: string,
  data: Partial<Pick<Location, "name" | "type" | "cityCode" | "address" | "timezone" | "activeShiftId">>
) {
  await updateDoc(doc(db, "locations", locationId), data)
}
