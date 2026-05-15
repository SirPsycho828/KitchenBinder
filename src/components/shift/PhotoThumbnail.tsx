import { useEffect, useState } from "react"
import { getPhotoUrl } from "@/lib/photo"
import { getPhotoBlob } from "@/lib/photoQueue"

interface PhotoThumbnailProps {
  locationId: string
  shiftId: string
  photoId: string
  onTap: () => void
}

export function PhotoThumbnail({
  locationId,
  shiftId,
  photoId,
  onTap,
}: PhotoThumbnailProps) {
  const [url, setUrl] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    let objectUrl: string | null = null
    setLoading(true)
    setUrl(null)

    async function loadPhoto() {
      // First try IndexedDB (photo might be queued for sync)
      const blob = await getPhotoBlob(photoId)
      if (!cancelled && blob) {
        objectUrl = URL.createObjectURL(blob)
        setUrl(objectUrl)
        setLoading(false)
        return
      }

      // Fall back to Cloud Storage
      try {
        const cloudUrl = await getPhotoUrl(locationId, shiftId, photoId)
        if (!cancelled) {
          setUrl(cloudUrl)
          setLoading(false)
        }
      } catch {
        if (!cancelled) setLoading(false)
      }
    }

    loadPhoto()

    return () => {
      cancelled = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [locationId, shiftId, photoId])

  return (
    <button
      type="button"
      onClick={onTap}
      className="h-16 w-16 rounded-lg border border-neutral-200 overflow-hidden flex-shrink-0 flex items-center justify-center bg-neutral-100 focus:outline-none focus:ring-2 focus:ring-primary"
      aria-label="View photo"
    >
      {loading ? (
        <svg
          className="h-5 w-5 animate-spin text-neutral-400"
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
      ) : url ? (
        <img
          src={url}
          alt="Log entry photo"
          className="h-full w-full object-cover"
        />
      ) : (
        /* Failed to load */
        <svg
          className="h-5 w-5 text-neutral-300"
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
      )}
    </button>
  )
}
