import {
  doc,
  updateDoc,
  collection,
  query,
  orderBy,
  getDocs,
  onSnapshot,
  serverTimestamp,
  type Unsubscribe,
} from "firebase/firestore"
import { db } from "@/lib/firebase"
import type { LogEntry } from "@/types"

function logEntriesCol(locationId: string, shiftId: string) {
  return collection(db, "locations", locationId, "shifts", shiftId, "logEntries")
}

export async function getLogEntries(locationId: string, shiftId: string) {
  const q = query(logEntriesCol(locationId, shiftId), orderBy("sortOrder"))
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as LogEntry)
}

export function subscribeToLogEntries(
  locationId: string,
  shiftId: string,
  callback: (entries: LogEntry[]) => void
): Unsubscribe {
  const q = query(logEntriesCol(locationId, shiftId), orderBy("sortOrder"))
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as LogEntry))
  })
}

export async function completeLogEntry(
  locationId: string,
  shiftId: string,
  entryId: string,
  data: {
    completed: boolean
    value?: string | null
    completedBy: string
    notes?: string
  }
) {
  await updateDoc(doc(db, "locations", locationId, "shifts", shiftId, "logEntries", entryId), {
    ...data,
    completedAt: data.completed ? serverTimestamp() : null,
  })
}

export async function flagLogEntry(
  locationId: string,
  shiftId: string,
  entryId: string,
  flagged: boolean
) {
  await updateDoc(doc(db, "locations", locationId, "shifts", shiftId, "logEntries", entryId), {
    flagged,
  })
}

export async function addPhotoToEntry(
  locationId: string,
  shiftId: string,
  entryId: string,
  photoId: string,
  currentPhotoIds: string[]
) {
  if (currentPhotoIds.length >= 3) {
    throw new Error("Maximum 3 photos per log entry")
  }
  await updateDoc(doc(db, "locations", locationId, "shifts", shiftId, "logEntries", entryId), {
    photoIds: [...currentPhotoIds, photoId],
  })
}

export async function updateLogEntryNotes(
  locationId: string,
  shiftId: string,
  entryId: string,
  notes: string
) {
  await updateDoc(doc(db, "locations", locationId, "shifts", shiftId, "logEntries", entryId), {
    notes,
  })
}

export async function updateLogEntryValue(
  locationId: string,
  shiftId: string,
  entryId: string,
  value: string | null
) {
  await updateDoc(doc(db, "locations", locationId, "shifts", shiftId, "logEntries", entryId), {
    value,
  })
}

export async function removePhotoFromEntry(
  locationId: string,
  shiftId: string,
  entryId: string,
  photoId: string,
  currentPhotoIds: string[]
) {
  await updateDoc(doc(db, "locations", locationId, "shifts", shiftId, "logEntries", entryId), {
    photoIds: currentPhotoIds.filter((id) => id !== photoId),
  })
}
