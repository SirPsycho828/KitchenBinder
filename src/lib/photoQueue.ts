import { openDB, type IDBPDatabase } from "idb"
import { ref, uploadBytes } from "firebase/storage"
import { storage } from "@/lib/firebase"

// ─── Schema ──────────────────────────────────────────────────────────────────

export interface PendingPhoto {
  photoId: string
  blob: Blob
  storagePath: string
  createdAt: number
  attempts: number
  lastAttempt: number
  status: "pending" | "uploading" | "failed" | "permanently_failed"
  // Metadata for updating Firestore after upload
  locationId: string
  shiftId: string
  entryId: string
}

const DB_NAME = "kitchenbinder"
const STORE = "pendingPhotos"

// ─── DB initialisation ───────────────────────────────────────────────────────

let dbPromise: Promise<IDBPDatabase> | null = null

export function getDb(): Promise<IDBPDatabase> {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE)) {
          db.createObjectStore(STORE, { keyPath: "photoId" })
        }
      },
    })
  }
  return dbPromise
}

// ─── Queue operations ────────────────────────────────────────────────────────

export async function enqueuePhoto(
  photo: Omit<PendingPhoto, "attempts" | "lastAttempt" | "status">
): Promise<void> {
  const db = await getDb()
  const record: PendingPhoto = {
    ...photo,
    attempts: 0,
    lastAttempt: 0,
    status: "pending",
  }
  await db.put(STORE, record)
}

export async function getPendingPhotos(): Promise<PendingPhoto[]> {
  const db = await getDb()
  const all = await db.getAll(STORE)
  return all
    .filter((p) => p.status === "pending" || p.status === "failed")
    .sort((a, b) => a.createdAt - b.createdAt)
}

export async function updatePhotoStatus(
  photoId: string,
  status: PendingPhoto["status"],
  attempts?: number
): Promise<void> {
  const db = await getDb()
  const record = await db.get(STORE, photoId)
  if (!record) return
  record.status = status
  if (attempts !== undefined) {
    record.attempts = attempts
    record.lastAttempt = Date.now()
  }
  await db.put(STORE, record)
}

export async function removePhoto(photoId: string): Promise<void> {
  const db = await getDb()
  await db.delete(STORE, photoId)
}

export async function getQueueSize(): Promise<number> {
  const db = await getDb()
  const all = await db.getAll(STORE)
  return all.reduce((total, p) => total + (p.blob?.size ?? 0), 0)
}

export async function getPhotoBlob(photoId: string): Promise<Blob | undefined> {
  const db = await getDb()
  const record = await db.get(STORE, photoId)
  return record?.blob
}

// ─── Retry delay helpers ─────────────────────────────────────────────────────

/** Returns the minimum milliseconds that must have elapsed before retrying. */
function retryDelayMs(attempts: number): number {
  if (attempts <= 1) return 0
  if (attempts === 2) return 60_000       // 1 min
  if (attempts === 3) return 5 * 60_000   // 5 min
  return 15 * 60_000                       // 15 min
}

// ─── Sync manager ────────────────────────────────────────────────────────────

export async function syncPendingPhotos(): Promise<{ synced: number; failed: number }> {
  const pending = await getPendingPhotos()
  let synced = 0
  let failed = 0

  for (const photo of pending) {
    const elapsed = Date.now() - photo.lastAttempt
    if (elapsed < retryDelayMs(photo.attempts)) {
      continue
    }

    await updatePhotoStatus(photo.photoId, "uploading")

    try {
      const storageRef = ref(storage, photo.storagePath)
      await uploadBytes(storageRef, photo.blob, {
        contentType: "image/jpeg",
      })
      await removePhoto(photo.photoId)
      synced++
    } catch {
      const nextAttempts = photo.attempts + 1
      const nextStatus: PendingPhoto["status"] =
        nextAttempts >= 10 ? "permanently_failed" : "failed"
      await updatePhotoStatus(photo.photoId, nextStatus, nextAttempts)
      failed++
    }
  }

  return { synced, failed }
}

// ─── Connectivity listener ────────────────────────────────────────────────────

let syncing = false

export function startPhotoSyncListener(): () => void {
  async function onOnline() {
    if (syncing) return
    syncing = true
    try {
      await syncPendingPhotos()
    } finally {
      syncing = false
    }
  }

  window.addEventListener("online", onOnline)

  // Also try on init if already online
  if (navigator.onLine) onOnline()

  return () => window.removeEventListener("online", onOnline)
}
