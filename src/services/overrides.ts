import {
  doc,
  setDoc,
  updateDoc,
  collection,
  query,
  where,
  orderBy,
  getDocs,
  serverTimestamp,
} from "firebase/firestore"
import { db } from "@/lib/firebase"
import type { Override } from "@/types"

export async function createOverride(data: {
  locationId: string
  credentialId: string
  userId: string
  approvedBy: string
  reason: string
  reasonDetail: string
  daysExpired: number
  shiftId: string
}) {
  const ref = doc(collection(db, "overrides"))
  await setDoc(ref, {
    ...data,
    createdAt: serverTimestamp(),
  })
  return ref.id
}

export async function updateOverrideShiftId(overrideId: string, shiftId: string) {
  await updateDoc(doc(db, "overrides", overrideId), { shiftId })
}

export async function getOverridesForLocation(locationId: string) {
  const q = query(
    collection(db, "overrides"),
    where("locationId", "==", locationId),
    orderBy("createdAt", "desc")
  )
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Override)
}
