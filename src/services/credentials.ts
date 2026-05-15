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
import type { Credential, CredentialType } from "@/types"

export async function getCredentialsForLocation(locationId: string) {
  const q = query(
    collection(db, "credentials"),
    where("locationId", "==", locationId),
    orderBy("expiresAt")
  )
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Credential)
}

export async function getCredentialsForUser(userId: string) {
  const q = query(collection(db, "credentials"), where("userId", "==", userId))
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Credential)
}

export async function createCredential(data: {
  userId: string
  locationId: string
  type: CredentialType
  customLabel: string
  issuedAt: Date | null
  expiresAt: Date
  photoPath: string
}) {
  const ref = doc(collection(db, "credentials"))
  await setDoc(ref, {
    ...data,
    status: "valid",
    lastAlertSent: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  return ref.id
}

export async function updateCredential(
  credentialId: string,
  data: Partial<Pick<Credential, "type" | "customLabel" | "expiresAt" | "photoPath">>
) {
  await updateDoc(doc(db, "credentials", credentialId), {
    ...data,
    updatedAt: serverTimestamp(),
  })
}
