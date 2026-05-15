import {
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  query,
  where,
  orderBy,
  getDocs,
  serverTimestamp,
} from "firebase/firestore"
import { db } from "@/lib/firebase"
import type { Credential, CredentialStatus, CredentialType } from "@/types"

export function computeCredentialStatus(expiresAt: Date): CredentialStatus {
  const now = new Date()
  const diffMs = expiresAt.getTime() - now.getTime()
  const diffDays = diffMs / (1000 * 60 * 60 * 24)
  if (diffDays < 0) return "expired"
  if (diffDays <= 60) return "expiring_soon"
  return "valid"
}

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
    status: computeCredentialStatus(data.expiresAt),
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
  const extra: Record<string, unknown> = {}
  if (data.expiresAt) {
    const expiresAt = (data.expiresAt as unknown as { toDate?: () => Date }).toDate
      ? (data.expiresAt as unknown as { toDate: () => Date }).toDate()
      : (data.expiresAt as unknown as Date)
    extra.status = computeCredentialStatus(expiresAt)
    extra.lastAlertSent = null
  }
  await updateDoc(doc(db, "credentials", credentialId), {
    ...data,
    ...extra,
    updatedAt: serverTimestamp(),
  })
}

export async function deleteCredential(credentialId: string): Promise<void> {
  await deleteDoc(doc(db, "credentials", credentialId))
}
