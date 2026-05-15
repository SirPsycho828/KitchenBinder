## Overview

KitchenBinder must work reliably in environments with poor or no connectivity -- inside food trucks, walk-in coolers, and commissary kitchens with weak signal. The offline strategy is built on Firestore's built-in offline persistence for all structured data, plus an IndexedDB queue for photos. The app should feel identical whether online or offline during core shift logging. Operations that require server-side processing (PDF export, account deletion, staff removal) surface a clear connectivity requirement.


## Dependencies

- `02_Database_Schema.md` -- All collections use Firestore offline persistence
- `03_API_Endpoints.md` -- Callable and triggered functions require connectivity
- `04_UI_Design_System.md` -- Offline indicator banner
- `11_Photo_Capture.md` -- Photo local storage and upload queue


## Firestore Offline Persistence

### Configuration

Enable Firestore offline persistence at app initialization:

- Enable multi-tab support (allows the app to work across multiple browser tabs, though this is an edge case for a mobile-first PWA)
- Cache size: use the default unlimited cache size setting. Firestore manages cache eviction automatically. At KitchenBinder's data volumes (small documents, limited per-location data), cache pressure is not a concern.

### What Gets Cached

Firestore caches every document the client reads or writes. For KitchenBinder, this means:

| Data | Cached When | Typical Cache Size |
|------|------------|-------------------|
| Current user document | On login | < 1KB |
| Location document | On login | < 1KB |
| Active shift + log entries | On shift open or view | < 50KB per shift |
| Recent shift history | On History tab view | ~20KB per page of 20 shifts |
| Templates | On template list view | ~10KB per template |
| Credentials | On Credentials tab view | ~5KB for a team of 8 |
| Staff invites | On Staff Management view | < 5KB |
| Overrides | On audit log view | < 10KB |

Total typical cache: under 1MB per location. Negligible.

### Write Behavior When Offline

Firestore queues all writes locally when offline:

1. The write appears immediately in the local cache (optimistic update)
2. Real-time listeners fire with the local data (UI updates instantly)
3. The write enters Firestore's internal pending writes queue
4. When connectivity returns, pending writes sync to the server automatically
5. If the server rejects a write (security rule violation, conflict), the local cache reverts

The app does not need to implement any custom write queuing for Firestore data.

### Read Behavior When Offline

- Queries return data from the local cache
- Documents never read before return empty results (not errors)
- Real-time listeners stay active and reflect local changes
- Snapshot metadata includes `fromCache: true` when serving cached data (available but not surfaced in UI for V1)


## Photo Sync Queue

Photos cannot use Firestore (binary blobs). They use a custom IndexedDB queue with Firebase Cloud Storage uploads.

### Queue Architecture

```
┌──────────────┐     ┌──────────────┐     ┌───────────────┐
│ Photo taken  │────▸│  IndexedDB   │────▸│ Cloud Storage │
│ & compressed │     │ pendingPhotos│     │  (uploaded)   │
└──────────────┘     └──────────────┘     └───────────────┘
                           │
                     Blob stored locally
                     until upload confirms
```

### IndexedDB Schema

Object store: `pendingPhotos`

| Field | Type | Notes |
|-------|------|-------|
| photoId | string (key) | UUID generated at capture |
| blob | Blob | Compressed JPEG |
| storagePath | string | Target Cloud Storage path |
| createdAt | number | Timestamp of capture |
| attempts | number | Upload attempt count |
| lastAttempt | number | Timestamp of last attempt |
| status | string | `pending`, `uploading`, `failed` |

### Upload Process

A sync manager runs whenever the app detects connectivity:

1. Query `pendingPhotos` where `status` is `pending` or `failed`
2. Sort by `createdAt` ascending (oldest first)
3. Upload sequentially (not in parallel, to avoid bandwidth contention on slow connections)
4. For each photo:
   a. Set `status` to `uploading`
   b. Upload blob to Cloud Storage at `storagePath`
   c. On success: delete the record from IndexedDB
   d. On failure: increment `attempts`, set `lastAttempt`, set `status` to `failed`
5. After processing all pending photos, sleep until next connectivity change or a new photo is added

### Retry Strategy

| Attempt | Delay Before Retry |
|---------|-------------------|
| 1st failure | Immediate retry on next sync cycle |
| 2nd failure | 1 minute delay |
| 3rd failure | 5 minute delay |
| 4th+ failure | 15 minute delay |

After 10 failed attempts, the photo is marked as `permanently_failed`. The user sees a persistent warning on the affected log entry thumbnail. Tapping the warning offers "Retry Upload" or "Delete Photo."

### Storage Limits

Monitor IndexedDB usage. If the pending queue exceeds 50MB (roughly 500 photos), prevent new photo captures with a message: "Photo storage is full. Connect to the internet to sync pending photos." This is a safety valve, not an expected scenario -- under normal conditions the queue drains quickly on reconnect.


## Connectivity Detection

### Online/Offline State

Use the browser's `navigator.onLine` property combined with a Firestore connectivity listener:

- `navigator.onLine` detects basic network availability
- Firestore's `.enableNetwork()` / `.disableNetwork()` is NOT used (let Firestore manage its own connection)
- The app considers itself "offline" when `navigator.onLine` is false

### Connectivity Change Events

Listen to `window.addEventListener('online', ...)` and `window.addEventListener('offline', ...)`:

- **On going offline**: show the offline indicator banner (see `04_UI_Design_System.md`)
- **On going online**: trigger the photo sync manager, then hide the banner once all pending writes and photos have synced

### Intermittent Connectivity

The app does not distinguish between "offline" and "slow connection." Firestore handles retries internally. Photo uploads may time out on very slow connections -- the retry strategy handles this.


## Conflict Resolution

### Firestore Conflicts

Firestore uses a last-write-wins model for document updates. For KitchenBinder:

| Scenario | Likelihood | Impact | Resolution |
|----------|-----------|--------|------------|
| Two users complete the same log entry simultaneously | Very low (small teams, different entries) | Minimal (last write wins, both marked it complete) | Acceptable. Last writer's userId and timestamp are recorded. |
| Two users update the same template | Very low (only owners edit templates, single owner per location) | Low | Last write wins. No conflict UI needed. |
| Offline user writes, then the document is deleted server-side before sync | Extremely low | Write recreates the document | Firestore security rules should prevent unauthorized recreation |

### Shift Open Race Condition

The most important conflict: two offline devices both try to open a shift.

1. Device A opens a shift offline (creates shift doc, sets `activeShiftId`)
2. Device B opens a shift offline (creates a different shift doc, sets `activeShiftId`)
3. Both sync when connectivity returns
4. Firestore processes both writes -- the second write to `activeShiftId` overwrites the first

**Mitigation**: Firestore security rules can include a conditional check: only allow setting `activeShiftId` if it is currently null. The first sync succeeds, the second is rejected. The rejected device sees the error on reconnect and shows: "Another shift was already opened. Switching to the active shift."

The log entries from the rejected shift are orphaned. A periodic cleanup function (or manual detection) can identify shifts with no matching `activeShiftId` reference and flag them for deletion. This is an edge case at V1 scale.


## Feature-Specific Offline Behavior

Summary of offline support across the app. Details are in each feature's file.

| Feature | Offline Support | Notes |
|---------|----------------|-------|
| Shift open | Full | Batched write queues locally |
| Shift logging (checklist, temps, notes) | Full | Individual doc writes queue locally |
| Shift close | Full | Write queues, `onShiftClose` function fires on sync |
| Photo capture | Full | Compressed blob stored in IndexedDB |
| Template viewing | Read from cache | Only templates previously loaded |
| Template editing | Full | Write queues locally |
| Credential viewing | Read from cache | Status may be stale by > 24h |
| Credential editing | Full | Write queues locally |
| Staff list viewing | Read from cache | Only if previously loaded |
| Staff invite creation | Partial | Write queues, but phone uniqueness check may miss conflicts |
| PDF export | Not available | Requires Cloud Function. Button disabled with message. |
| Account deletion | Not available | Requires Cloud Function. |
| Staff removal | Not available | Requires Cloud Function. |


## PWA Service Worker

KitchenBinder is deployed as a PWA. The service worker handles:

- **App shell caching**: HTML, CSS, JS bundles cached on install for instant offline load
- **Font caching**: Inter font files cached after first load
- **API routing**: Firestore SDK handles its own network layer; the service worker does not intercept Firestore requests
- **Update flow**: When a new version is deployed, the service worker detects it on next online visit. Show a non-blocking banner: "An update is available. Tap to refresh." Do not force-refresh mid-shift.


## Gaps & Assumptions

| Item | Detail |
|------|--------|
| **IndexedDB availability** | IndexedDB is available in all target browsers (modern mobile Chrome and Safari). Private/incognito browsing may limit storage. Not a practical concern since users install the PWA to their home screen. |
| **Cache invalidation** | Firestore manages its own cache. There is no manual cache clear mechanism in the app. If a user's cache becomes corrupted, the only fix is to clear browser data for the PWA (which also clears pending writes). A "clear cache" option in Settings could be added post-MVP with appropriate warnings. |
| **Background sync** | The Background Sync API could allow photo uploads to continue when the app is backgrounded. Browser support is inconsistent (Chrome supports it, Safari does not). V1 relies on uploads happening while the app is in the foreground. Backgrounded uploads are deferred to post-MVP. |
| **Data volume at scale** | Firestore cache grows with each shift viewed. After a year of daily shifts with 10-50 entries each, the cache could reach 20-50MB. Firestore's automatic eviction handles this, but behavior at scale should be monitored. |
| **Pending write indicators** | V1 does not show per-document sync status (e.g., "this checklist item hasn't synced yet"). Only the global offline banner and photo upload indicators exist. Per-document sync status is a post-MVP polish item. |  
