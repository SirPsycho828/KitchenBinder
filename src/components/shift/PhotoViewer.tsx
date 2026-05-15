import { useEffect, useState } from "react"
import { deleteShiftPhoto, getPhotoUrl } from "@/lib/photo"
import { removePhotoFromEntry } from "@/services/logEntries"
import { updateShiftPhotoCount } from "@/services/shifts"

interface PhotoViewerProps {
  open: boolean
  onClose: () => void
  locationId: string
  shiftId: string
  photoIds: string[]
  initialPhotoId: string
  entryId: string
  shiftPhotoCount: number
  readOnly?: boolean
  onPhotoDeleted?: () => void
}

export function PhotoViewer({
  open,
  onClose,
  locationId,
  shiftId,
  photoIds,
  initialPhotoId,
  entryId,
  readOnly = false,
  onPhotoDeleted,
}: PhotoViewerProps) {
  const [currentPhotoId, setCurrentPhotoId] = useState(initialPhotoId)
  const [url, setUrl] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [deleting, setDeleting] = useState(false)

  // Sync current photo when modal opens or initialPhotoId changes
  useEffect(() => {
    if (open) {
      setCurrentPhotoId(initialPhotoId)
    }
  }, [open, initialPhotoId])

  // Load URL whenever current photo changes
  useEffect(() => {
    if (!open) return
    let cancelled = false
    setLoading(true)
    setUrl(null)
    getPhotoUrl(locationId, shiftId, currentPhotoId)
      .then((u) => {
        if (!cancelled) {
          setUrl(u)
          setLoading(false)
        }
      })
      .catch(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [open, locationId, shiftId, currentPhotoId])

  // Close on Escape key
  useEffect(() => {
    if (!open) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [open, onClose])

  if (!open) return null

  const currentIndex = photoIds.indexOf(currentPhotoId)
  const hasPrev = currentIndex > 0
  const hasNext = currentIndex < photoIds.length - 1

  async function handleDelete() {
    if (!window.confirm("Delete this photo?")) return
    setDeleting(true)
    try {
      await deleteShiftPhoto(locationId, shiftId, currentPhotoId)
      await removePhotoFromEntry(locationId, shiftId, entryId, currentPhotoId, photoIds)
      await updateShiftPhotoCount(locationId, shiftId, -1)
      onPhotoDeleted?.()

      // Navigate to next photo or close if last
      const remainingIds = photoIds.filter((id) => id !== currentPhotoId)
      if (remainingIds.length === 0) {
        onClose()
      } else {
        // Go to next photo, or previous if we were on the last one
        const nextId = photoIds[currentIndex + 1] ?? photoIds[currentIndex - 1]
        setCurrentPhotoId(nextId)
      }
    } catch (err) {
      console.error("Failed to delete photo:", err)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90"
      onClick={onClose}
    >
      <div
        className="relative w-full h-full flex items-center justify-center"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button — top right */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 z-10 p-2 rounded-full bg-black/40 text-white hover:bg-black/60 transition-colors"
          aria-label="Close"
        >
          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Delete button — top left (only if not readOnly) */}
        {!readOnly && (
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            className="absolute top-4 left-4 z-10 p-2 rounded-full bg-black/40 text-white hover:bg-red-600/80 transition-colors disabled:opacity-40"
            aria-label="Delete photo"
          >
            {deleting ? (
              <svg className="h-6 w-6 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            ) : (
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
              </svg>
            )}
          </button>
        )}

        {/* Photo counter */}
        {photoIds.length > 1 && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-10 px-3 py-1 rounded-full bg-black/40 text-white text-sm">
            {currentIndex + 1} / {photoIds.length}
          </div>
        )}

        {/* Main photo */}
        <div className="w-full max-w-2xl px-4 flex items-center justify-center">
          {loading ? (
            <svg className="h-10 w-10 animate-spin text-white/60" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          ) : url ? (
            <img
              src={url}
              alt="Shift log photo"
              className="max-h-[80vh] max-w-full rounded-lg object-contain"
            />
          ) : (
            <p className="text-white/60 text-sm">Failed to load photo</p>
          )}
        </div>

        {/* Previous button */}
        {hasPrev && (
          <button
            type="button"
            onClick={() => setCurrentPhotoId(photoIds[currentIndex - 1])}
            className="absolute left-4 top-1/2 -translate-y-1/2 z-10 p-2 rounded-full bg-black/40 text-white hover:bg-black/60 transition-colors"
            aria-label="Previous photo"
          >
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
            </svg>
          </button>
        )}

        {/* Next button */}
        {hasNext && (
          <button
            type="button"
            onClick={() => setCurrentPhotoId(photoIds[currentIndex + 1])}
            className="absolute right-4 top-1/2 -translate-y-1/2 z-10 p-2 rounded-full bg-black/40 text-white hover:bg-black/60 transition-colors"
            aria-label="Next photo"
          >
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
            </svg>
          </button>
        )}
      </div>
    </div>
  )
}
