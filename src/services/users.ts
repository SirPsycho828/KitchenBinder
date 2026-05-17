import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  serverTimestamp,
  query,
  collection,
  where,
  getDocs,
  arrayUnion,
  arrayRemove,
} from "firebase/firestore"
import { db } from "@/lib/firebase"
import type { User } from "@/types"

export async function getUser(uid: string) {
  const snap = await getDoc(doc(db, "users", uid))
  return snap.exists() ? ({ id: snap.id, ...snap.data() } as User) : null
}

export async function createUser(
  uid: string,
  data: {
    phone: string
    email: string
    displayName: string
    role: "owner" | "staff"
    locationIds: string[]
    activeLocationId: string | null
  }
) {
  await setDoc(doc(db, "users", uid), {
    ...data,
    createdAt: serverTimestamp(),
    lastActiveAt: serverTimestamp(),
  })
}

export async function updateLastActive(uid: string) {
  await updateDoc(doc(db, "users", uid), {
    lastActiveAt: serverTimestamp(),
  })
}

export async function updateUser(
  uid: string,
  data: Partial<Pick<User, "displayName" | "activeLocationId">>
) {
  await updateDoc(doc(db, "users", uid), data)
}

export async function addLocationToUser(uid: string, locationId: string) {
  await updateDoc(doc(db, "users", uid), {
    locationIds: arrayUnion(locationId),
    activeLocationId: locationId,
  })
}

export async function getStaffForLocation(locationId: string) {
  const q = query(
    collection(db, "users"),
    where("locationIds", "array-contains", locationId)
  )
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as User)
}

export async function getUsersForLocation(locationId: string) {
  return getStaffForLocation(locationId)
}

export async function removeUserFromLocation(uid: string, locationId: string) {
  await updateDoc(doc(db, "users", uid), {
    locationIds: arrayRemove(locationId),
    activeLocationId: null,
  })
}
