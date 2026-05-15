▸ Extended thinking (253 chars)  
## Overview

Photos are KitchenBinder's evidence layer. Timestamped photos attached to shift log entries prove that temperature checks, cleaning tasks, and prep work actually happened. Photos are also used for credential certificates. All photos are compressed client-side before storage, queued locally when offline, and synced to Firebase Cloud Storage when connectivity is available.


## Dependencies

- `02_Database_Schema.md` -- `logEntries.photoIds` array, Cloud Storage path structure
- `03_API_Endpoints.md` -- Cloud Storage security rules
- `04_UI_Design_System.md` -- Photo thumbnail component pattern
- `10_Shift_Logging.md` -- Photo attachment per log entry
- `12_Credential_Tracking.md` -- Certificate photo upload
- `15_Offline_Sync.md` -- Offline queue and sync behavior


## Photo Sources

### Shift Log Photos

Attached to individual `logEntries` documents during an active shift. Evidence of completed tasks.

- Triggered by tapping the camera icon on a checklist item
- Max 3 photos per log entry
- Max 20 photos per shift (across all entries)
- Stored at: `locations/{locationId}/shifts/{shiftId}/photos/{photoId}.jpg`

### Credential Photos

A single photo of a certificate or permit document, attached to a `credentials` document.

- Triggered during credential creation or edit
- One photo per credential (replacing uploads a new photo and deletes the old one)
- Stored at: `locations/{locationId}/credentials/{credentialId}/certificate.jpg`


## Capture Flow

### Step 1: Source Selection

When the user taps a camera button, show a bottom sheet with two options:

- **Take Photo** -- opens device camera
- **Choose from Library** -- opens device photo picker

Both use standard browser APIs: `<input type="file" accept="image/*" capture="environment">` for camera, `<input type="file" accept="image/*">` for library.

The `capture="environment"` attribute requests the rear-facing camera by default, which is appropriate for documenting kitchen conditions rather than selfies.

### Step 2: Compression

Once an image is selected or captured, compress it before any storage:

| Parameter | Value | Rationale |
|-----------|-------|-----------|
| Quality | 80% | Visually indistinguishable from original for documentation purposes |
| Max width | 1200px | Sufficient detail for inspection evidence. Larger is unnecessary. |
| Max height | 1200px | Maintain aspect ratio, constrain longest edge |
| Format | JPEG | Universal support, good compression for photos |

Use the Canvas API for client-side compression:
1. Draw the image onto an offscreen canvas at the target dimensions
2. Export as JPEG at 80% quality via `canvas.toBlob()`
3. Resulting file size is typically 50-150KB per photo

### Step 3: Metadata Stamping

Before saving, capture metadata for the photo record:

| Metadata | Source | Stored Where |
|----------|--------|-------------|
| Timestamp | `Date.now()` at capture | Firestore photo record |
| Captured by | Current user's ID | Firestore photo record |
| Original filename | From file input | Not stored (irrelevant) |

GPS/EXIF data from the original image is stripped during canvas re-encoding. This is acceptable -- location data is at the kitchen level, not per-photo.

### Step 4: Local Storage

The compressed blob is stored locally before upload:

1. Generate a unique `photoId` (UUID)
2. Store the blob in IndexedDB under a `pendingPhotos` object store, keyed by `photoId`
3. Update the `logEntries` document: append `photoId` to the `photoIds` array
4. Display the photo immediately as a thumbnail from the local blob

This ensures the photo appears in the UI instantly, regardless of upload status.

### Step 5: Upload

If online, upload begins immediately after local storage:

1. Upload compressed blob to Cloud Storage at the appropriate path
2. On success: remove the blob from IndexedDB `pendingPhotos`
3. On failure: blob remains in IndexedDB, retry on next sync cycle (see `15_Offline_Sync.md`)

Upload uses Firebase Cloud Storage SDK's `uploadBytes()` with content type `image/jpeg`.


## Photo Display

### Thumbnail in Checklist

- Size: 64x64px, `rounded-lg`, 1px `neutral-200` border
- Displayed in the expanded entry view (see `10_Shift_Logging.md`)
- Multiple thumbnails in a horizontal row, max 3
- Source priority: local IndexedDB blob first, Cloud Storage URL as fallback
- Camera icon badge shows count when photos are attached (e.g., "2")

### Sync Status Indicator

Each thumbnail shows its upload state:

| State | Indicator |
|-------|-----------|
| Uploaded | None (clean thumbnail) |
| Uploading | Circular progress ring overlay |
| Pending (offline) | Small cloud-with-arrow icon in bottom-right corner |
| Upload failed | Small warning icon in bottom-right corner, tappable to retry |

### Full-Size View

Tapping a thumbnail opens a full-screen modal overlay:

- Photo displayed at full width, vertically centered
- Dark backdrop
- Metadata bar at the bottom: timestamp (in location timezone) and "Taken by [name]"
- Swipe left/right to navigate between photos on the same entry
- Close button (X) in top-right corner
- Delete button (trash icon) in top-left corner (only while shift is open)


## Photo Deletion

Available only while the shift is open. Once a shift is closed, photos are permanent.

1. Tap thumbnail to open full-size view
2. Tap trash icon
3. Confirmation: "Delete this photo?" with Cancel and Delete buttons
4. On confirm:
   - Remove `photoId` from the `logEntries.photoIds` array
   - Delete from Cloud Storage (if already uploaded)
   - Delete from IndexedDB `pendingPhotos` (if still pending)
   - Decrement the shift's `photoCount`


## Photo Count Enforcement

### Per-Entry Limit: 3

- When an entry has 3 photos, the camera icon is disabled with a tooltip: "Maximum 3 photos per item"
- Enforced client-side only

### Per-Shift Limit: 20

- Tracked by `shifts.photoCount` field, incremented on photo add, decremented on delete
- When the shift reaches 20 photos, all camera icons across all entries are disabled
- A toast appears: "Photo limit reached (20 per shift)"
- Enforced client-side. The `photoCount` field is a convenience counter, not a security rule. Cloud Storage rules do not enforce this limit.

### Why Cap at 20

At ~100KB average per compressed photo, 20 photos per shift equals ~2MB per shift. Over 365 daily shifts, that is ~730MB per location per year. The cap prevents unbounded storage growth while still allowing thorough documentation of a typical 10-15 item checklist.


## Credential Photo Handling

Credential photos follow the same compression pipeline but with a simpler lifecycle:

1. During credential creation or edit, tap "Upload Certificate Photo"
2. Same source selection (camera or library) and compression
3. Upload to `locations/{locationId}/credentials/{credentialId}/certificate.jpg`
4. Store `photoPath` on the credential document
5. Replacing a photo: upload the new one, delete the old one from Cloud Storage, update `photoPath`
6. No per-credential photo limit beyond the single certificate image

Credential photos persist as long as the credential exists, regardless of shift lifecycle.


## Storage Costs

Estimated per-location annual storage:

| Source | Calculation | Estimate |
|--------|-------------|----------|
| Shift photos | 20 photos x 100KB x 365 days | ~730MB |
| Credential photos | 20 staff x 2 credentials x 200KB | ~8MB |
| PDF exports | Cleaned up after 7 days | Negligible |
| **Total** | | **~740MB/year** |

At Firebase Cloud Storage pricing (~$0.026/GB/month), this is approximately $0.23/month per active location. Negligible at V1 scale.


## Browser Compatibility

Photo capture depends on browser APIs that are well-supported on modern mobile browsers:

| API | Purpose | Support |
|-----|---------|---------|
| `<input type="file" capture>` | Camera access | iOS Safari 11+, Chrome Android 25+ |
| Canvas API | Image compression | Universal |
| IndexedDB | Local blob storage | Universal |
| Firebase Storage SDK | Cloud upload | Universal |

No polyfills needed for the target audience (mobile phone users on recent OS versions).


## Gaps & Assumptions

| Item | Detail |
|------|--------|
| **HEIF/HEIC handling** | iOS devices may capture in HEIF format. The Canvas API re-encoding to JPEG handles conversion implicitly. If edge cases arise with certain iOS versions, a client-side conversion library may be needed. |
| **Photo orientation** | EXIF orientation data is lost during canvas re-encoding. The canvas draw should check EXIF orientation and rotate accordingly before compression. Most modern browsers handle this automatically but older Android WebViews may not. |
| **IndexedDB storage limits** | Mobile browsers typically allow 50MB+ of IndexedDB storage. With photos at ~100KB each, this supports 500+ pending photos before hitting limits. In practice, pending photos sync quickly and the queue stays small. |
| **Photo integrity** | No hash or signature is applied to photos. A technically sophisticated user could replace a photo blob in IndexedDB before upload. For V1, the timestamp and userId metadata provide sufficient audit trail. Tamper-proofing is a post-MVP consideration. |
| **Video capture** | Not supported in V1. Photos only. Some operators might want short video clips for evidence (e.g., running water temperature). Deferred to `18_Future_Features.md`. |
| **Bulk photo cleanup** | No admin tool to bulk-delete photos for a location or date range. Account deletion handles full cleanup. Per-shift deletion is available through shift deletion (owner only). |  
