import { useRef, useState } from "react"
import { compressImage } from "@/lib/photo"
import { enqueuePhoto, getQueueSize, syncPendingPhotos } from "@/lib/photoQueue"
import { addPhotoToEntry } from "@/services/logEntries"
import { updateShiftPhotoCount } from "@/services/shifts"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

interface PhotoCaptureProps {
  locationId: string
  shiftId: string
  entryId: string
  photoIds: string[]
  shiftPhotoCount: number
  onPhotoAdded: () => void
}

export function PhotoCapture({
  locationId,
  shiftId,
  entryId,
  photoIds,
  shiftPhotoCount,
  onPhotoAdded,
}: PhotoCaptureProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [uploading, setUploading] = useState(false)
  const cameraInputRef = useRef<HTMLInputElement>(null)
  const libraryInputRef = useRef<HTMLInputElement>(null)

  const atEntryLimit = photoIds.length >= 3
  const atShiftLimit = shiftPhotoCount >= 20
  const disabled = atEntryLimit || atShiftLimit

  async function handleFileSelected(file: File | undefined) {
    if (!file) return
    setMenuOpen(false)
    setUploading(true)
    try {
      // Check queue size limit (50MB)
      const queueSize = await getQueueSize()
      if (queueSize > 50 * 1024 * 1024) {
        toast.error("Photo storage is full. Connect to sync.")
        return
      }

      const photoId = crypto.randomUUID()
      const blob = await compressImage(file)

      // Queue in IndexedDB instead of direct upload
      await enqueuePhoto({
        photoId,
        blob,
        storagePath: `locations/${locationId}/shifts/${shiftId}/photos/${photoId}.jpg`,
        createdAt: Date.now(),
        locationId,
        shiftId,
        entryId,
      })

      // Update Firestore immediately (Firestore handles offline writes)
      await addPhotoToEntry(locationId, shiftId, entryId, photoId, photoIds)
      await updateShiftPhotoCount(locationId, shiftId, 1)

      // Trigger sync if online
      if (navigator.onLine) {
        syncPendingPhotos()
      }

      onPhotoAdded()
    } catch (err) {
      console.error("Photo capture failed:", err)
      toast.error("Failed to save photo")
    } finally {
      setUploading(false)
      // Reset file inputs so the same file can be selected again if needed
      if (cameraInputRef.current) cameraInputRef.current.value = ""
      if (libraryInputRef.current) libraryInputRef.current.value = ""
    }
  }

  return (
    <div className="relative">
      {/* Hidden file inputs */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => handleFileSelected(e.target.files?.[0])}
      />
      <input
        ref={libraryInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => handleFileSelected(e.target.files?.[0])}
      />

      {/* Camera button */}
      <button
        type="button"
        disabled={disabled || uploading}
        onClick={() => {
          if (!disabled && !uploading) setMenuOpen((v) => !v)
        }}
        className={cn(
          "relative flex items-center gap-1 text-muted-foreground transition-colors",
          !disabled && !uploading && "hover:text-muted-foreground",
          (disabled || uploading) && "opacity-40 cursor-not-allowed"
        )}
        aria-label="Add photo"
      >
        {/* Spinner overlay while uploading */}
        {uploading ? (
          <svg
            className="h-5 w-5 animate-spin text-primary"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
            />
          </svg>
        ) : (
          <svg
            className="h-5 w-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.5}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z"
            />
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0z"
            />
          </svg>
        )}

        {/* Badge */}
        {photoIds.length > 0 && (
          <span className="text-xs font-medium">{photoIds.length}</span>
        )}
      </button>

      {/* Dropdown menu */}
      {menuOpen && !uploading && (
        <>
          {/* Backdrop to close menu */}
          <div
            className="fixed inset-0 z-10"
            onClick={() => setMenuOpen(false)}
          />
          <div className="absolute right-0 bottom-full mb-1 z-20 bg-card rounded-lg shadow-lg border border-border overflow-hidden min-w-[160px]">
            <button
              type="button"
              className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-foreground hover:bg-background transition-colors"
              onClick={() => {
                setMenuOpen(false)
                cameraInputRef.current?.click()
              }}
            >
              <svg
                className="h-4 w-4 text-muted-foreground"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.5}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0z"
                />
              </svg>
              Take Photo
            </button>
            <button
              type="button"
              className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-foreground hover:bg-background transition-colors border-t border-border"
              onClick={() => {
                setMenuOpen(false)
                libraryInputRef.current?.click()
              }}
            >
              <svg
                className="h-4 w-4 text-muted-foreground"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.5}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.41a2.25 2.25 0 013.182 0l2.909 2.91M3.75 21h16.5a2.25 2.25 0 002.25-2.25V5.25A2.25 2.25 0 0020.25 3H3.75A2.25 2.25 0 001.5 5.25v13.5A2.25 2.25 0 003.75 21z"
                />
              </svg>
              Choose from Library
            </button>
          </div>
        </>
      )}
    </div>
  )
}
