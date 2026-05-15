import { ref, uploadBytes, getDownloadURL, deleteObject } from "firebase/storage"
import { storage } from "@/lib/firebase"

/**
 * Compress an image file using Canvas API.
 * Output: JPEG at 80% quality, max 1200px on longest edge.
 */
export async function compressImage(file: File): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      const maxDim = 1200
      let { width, height } = img

      if (width > maxDim || height > maxDim) {
        if (width > height) {
          height = Math.round((height * maxDim) / width)
          width = maxDim
        } else {
          width = Math.round((width * maxDim) / height)
          height = maxDim
        }
      }

      const canvas = document.createElement("canvas")
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext("2d")!
      ctx.drawImage(img, 0, 0, width, height)

      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob)
          else reject(new Error("Failed to compress image"))
        },
        "image/jpeg",
        0.8
      )
    }
    img.onerror = () => reject(new Error("Failed to load image"))
    img.src = URL.createObjectURL(file)
  })
}

/**
 * Upload a compressed photo blob to Cloud Storage.
 * Path: locations/{locationId}/shifts/{shiftId}/photos/{photoId}.jpg
 */
export async function uploadShiftPhoto(
  locationId: string,
  shiftId: string,
  photoId: string,
  blob: Blob
): Promise<string> {
  const photoRef = ref(
    storage,
    `locations/${locationId}/shifts/${shiftId}/photos/${photoId}.jpg`
  )
  await uploadBytes(photoRef, blob, { contentType: "image/jpeg" })
  return getDownloadURL(photoRef)
}

/**
 * Delete a photo from Cloud Storage.
 */
export async function deleteShiftPhoto(
  locationId: string,
  shiftId: string,
  photoId: string
): Promise<void> {
  const photoRef = ref(
    storage,
    `locations/${locationId}/shifts/${shiftId}/photos/${photoId}.jpg`
  )
  await deleteObject(photoRef)
}

/**
 * Get the download URL for a photo.
 */
export async function getPhotoUrl(
  locationId: string,
  shiftId: string,
  photoId: string
): Promise<string> {
  const photoRef = ref(
    storage,
    `locations/${locationId}/shifts/${shiftId}/photos/${photoId}.jpg`
  )
  return getDownloadURL(photoRef)
}

/**
 * Upload a credential photo blob to Cloud Storage.
 * Path: locations/{locationId}/credentials/{credentialId}.jpg
 */
export async function uploadCredentialPhoto(
  locationId: string,
  credentialId: string,
  blob: Blob
): Promise<string> {
  const photoRef = ref(
    storage,
    `locations/${locationId}/credentials/${credentialId}.jpg`
  )
  await uploadBytes(photoRef, blob, { contentType: "image/jpeg" })
  return getDownloadURL(photoRef)
}

/**
 * Delete a credential photo from Cloud Storage.
 */
export async function deleteCredentialPhoto(
  locationId: string,
  credentialId: string
): Promise<void> {
  const photoRef = ref(
    storage,
    `locations/${locationId}/credentials/${credentialId}.jpg`
  )
  await deleteObject(photoRef)
}

/**
 * Get the download URL for a credential photo.
 */
export async function getCredentialPhotoUrl(
  locationId: string,
  credentialId: string
): Promise<string> {
  const photoRef = ref(
    storage,
    `locations/${locationId}/credentials/${credentialId}.jpg`
  )
  return getDownloadURL(photoRef)
}
