import {
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  query,
  where,
  getDocs,
  serverTimestamp,
} from "firebase/firestore"
import { db } from "@/lib/firebase"
import type { StaffInvite } from "@/types"

export async function createInvite(data: {
  phone: string
  locationId: string
  invitedBy: string
  displayName: string
}) {
  const ref = doc(collection(db, "staffInvites"))
  await setDoc(ref, {
    ...data,
    status: "pending" as const,
    createdAt: serverTimestamp(),
    claimedAt: null,
  })
  return ref.id
}

export async function findPendingInvite(phone: string) {
  const q = query(
    collection(db, "staffInvites"),
    where("phone", "==", phone),
    where("status", "==", "pending")
  )
  const snap = await getDocs(q)
  return snap.empty ? null : ({ id: snap.docs[0].id, ...snap.docs[0].data() } as StaffInvite)
}

export async function claimInvite(inviteId: string) {
  await updateDoc(doc(db, "staffInvites", inviteId), {
    status: "claimed",
    claimedAt: serverTimestamp(),
  })
}

export async function getInvitesForLocation(locationId: string) {
  const q = query(
    collection(db, "staffInvites"),
    where("locationId", "==", locationId)
  )
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as StaffInvite)
}

export async function deleteInvite(inviteId: string) {
  await deleteDoc(doc(db, "staffInvites", inviteId))
}

export async function getPendingInvitesForLocation(locationId: string) {
  const q = query(
    collection(db, "staffInvites"),
    where("locationId", "==", locationId),
    where("status", "==", "pending")
  )
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as StaffInvite)
}
