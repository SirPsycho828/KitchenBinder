import {
  doc,
  getDoc,
  collection,
  query,
  orderBy,
  limit,
  getDocs,
  startAfter,
  serverTimestamp,
  writeBatch,
  type DocumentSnapshot,
} from "firebase/firestore"
import { db } from "@/lib/firebase"
import type { Shift, TemplateSnapshot, ShiftSummary } from "@/types"

function shiftsCol(locationId: string) {
  return collection(db, "locations", locationId, "shifts")
}

export async function getShift(locationId: string, shiftId: string) {
  const snap = await getDoc(doc(db, "locations", locationId, "shifts", shiftId))
  return snap.exists() ? ({ id: snap.id, ...snap.data() } as Shift) : null
}

export async function openShift(
  locationId: string,
  userId: string,
  templateId: string,
  templateSnapshot: TemplateSnapshot
) {
  const batch = writeBatch(db)
  const shiftRef = doc(shiftsCol(locationId))

  batch.set(shiftRef, {
    locationId,
    openedBy: userId,
    closedBy: null,
    templateId,
    templateSnapshot,
    status: "open",
    openedAt: serverTimestamp(),
    closedAt: null,
    photoCount: 0,
    summary: null,
  })

  // Create log entries from template items
  for (const item of templateSnapshot.items) {
    const entryRef = doc(collection(shiftRef, "logEntries"))
    batch.set(entryRef, {
      type: item.type,
      label: item.label,
      completed: false,
      value: null,
      unit: item.unit,
      flagged: false,
      notes: "",
      photoIds: [],
      completedBy: null,
      completedAt: null,
      sortOrder: item.sortOrder,
    })
  }

  // Set active shift on location
  batch.update(doc(db, "locations", locationId), {
    activeShiftId: shiftRef.id,
  })

  await batch.commit()
  return shiftRef.id
}

export async function closeShift(
  locationId: string,
  shiftId: string,
  userId: string,
  summary: ShiftSummary
) {
  const batch = writeBatch(db)

  batch.update(doc(db, "locations", locationId, "shifts", shiftId), {
    status: "closed",
    closedBy: userId,
    closedAt: serverTimestamp(),
    summary,
  })

  batch.update(doc(db, "locations", locationId), {
    activeShiftId: null,
  })

  await batch.commit()
}

export async function getShiftHistory(
  locationId: string,
  pageSize = 20,
  lastDoc?: DocumentSnapshot
) {
  let q = query(
    shiftsCol(locationId),
    orderBy("openedAt", "desc"),
    limit(pageSize)
  )
  if (lastDoc) {
    q = query(q, startAfter(lastDoc))
  }
  const snap = await getDocs(q)
  return {
    shifts: snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Shift),
    lastDoc: snap.docs[snap.docs.length - 1] ?? null,
  }
}
