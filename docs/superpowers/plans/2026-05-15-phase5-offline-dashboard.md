# Phase 5: Offline Sync & Dashboard — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add IndexedDB photo queue with background sync, PWA service worker for offline app shell, and transform the Shift tab into a full dashboard with greeting, credential alerts, and recent shifts.

**Architecture:** Photo queue stores compressed blobs in IndexedDB and syncs them to Cloud Storage when online. PWA uses vite-plugin-pwa for service worker generation and app shell caching. The dashboard replaces the current ShiftPage with a card-based layout that shows contextual information (active shift, credential warnings, recent history) while preserving the existing shift open/active flows.

**Tech Stack:** IndexedDB (idb library), vite-plugin-pwa, Workbox, React 19, Firestore

---

### Task 1: Photo sync queue (IndexedDB + sync manager)

**Files:**
- Create: `src/lib/photoQueue.ts`

**Why:** Photos can't use Firestore's offline persistence. Need an IndexedDB queue that stores compressed blobs locally and uploads them when connectivity returns.

- [ ] **Step 1:** Install `idb` library: `pnpm add idb`

- [ ] **Step 2:** Create `src/lib/photoQueue.ts` with IndexedDB schema and queue operations:

```ts
import { openDB, type IDBPDatabase } from "idb"

interface PendingPhoto {
  photoId: string        // UUID key
  blob: Blob             // compressed JPEG
  storagePath: string    // Cloud Storage target path
  createdAt: number      // timestamp
  attempts: number       // upload attempt count
  lastAttempt: number    // timestamp of last attempt
  status: "pending" | "uploading" | "failed" | "permanently_failed"
  // Metadata for updating Firestore after upload
  locationId: string
  shiftId: string
  entryId: string
}
```

Functions to implement:
- `getDb(): Promise<IDBPDatabase>` — opens/creates the `kitchenbinder` database with `pendingPhotos` object store (keyPath: `photoId`)
- `enqueuePhoto(photo: Omit<PendingPhoto, "attempts" | "lastAttempt" | "status">): Promise<void>` — adds to queue with `attempts: 0, lastAttempt: 0, status: "pending"`
- `getPendingPhotos(): Promise<PendingPhoto[]>` — returns all photos with status `"pending"` or `"failed"`, sorted by createdAt ascending
- `updatePhotoStatus(photoId: string, status: PendingPhoto["status"], attempts?: number): Promise<void>`
- `removePhoto(photoId: string): Promise<void>` — deletes from IndexedDB
- `getQueueSize(): Promise<number>` — returns total blob size in bytes (for 50MB limit check)
- `getPhotoBlob(photoId: string): Promise<Blob | undefined>` — returns the blob for local display

- [ ] **Step 3:** Add sync manager function:

```ts
import { ref, uploadBytes } from "firebase/storage"
import { storage } from "@/lib/firebase"

export async function syncPendingPhotos(): Promise<{ synced: number; failed: number }>
```

Logic:
- Get all pending/failed photos (skip `permanently_failed`)
- For failed photos, check retry delay: attempt 1 = immediate, 2 = 1min, 3 = 5min, 4+ = 15min. Skip if not enough time has elapsed since `lastAttempt`.
- Process sequentially (one at a time to avoid bandwidth contention)
- For each: set status to `"uploading"`, upload blob to `storagePath` via Firebase Storage, on success call `removePhoto`, on failure increment attempts and set status to `"failed"`. If attempts >= 10, set to `"permanently_failed"`.
- Return counts.

- [ ] **Step 4:** Add connectivity listener that triggers sync:

```ts
let syncing = false
export function startPhotoSyncListener(): () => void {
  async function onOnline() {
    if (syncing) return
    syncing = true
    try { await syncPendingPhotos() }
    finally { syncing = false }
  }
  window.addEventListener("online", onOnline)
  // Also try on init if already online
  if (navigator.onLine) onOnline()
  return () => window.removeEventListener("online", onOnline)
}
```

- [ ] **Step 5:** Build, commit: `offline: add IndexedDB photo queue with sync manager`

**Acceptance:** Build passes. Photo queue operations are typed and exported.

---

### Task 2: Integrate photo queue into PhotoCapture

**Files:**
- Modify: `src/components/shift/PhotoCapture.tsx`
- Modify: `src/components/shift/PhotoThumbnail.tsx`
- Modify: `src/App.tsx` or main entry point (start sync listener)

**Why:** Currently PhotoCapture uploads directly to Cloud Storage. Need to queue photos in IndexedDB first, then sync in background. Also need to display queued photos from local blobs.

- [ ] **Step 1:** Update `PhotoCapture.tsx` `handleFileSelected`:
- After `compressImage`, instead of calling `uploadShiftPhoto` directly:
  - Check queue size. If > 50MB, toast "Photo storage is full. Connect to sync." and return.
  - Generate photoId
  - Call `enqueuePhoto({ photoId, blob, storagePath: \`locations/${locationId}/shifts/${shiftId}/photos/${photoId}.jpg\`, createdAt: Date.now(), locationId, shiftId, entryId })`
  - Call `addPhotoToEntry` and `updateShiftPhotoCount` immediately (Firestore handles offline writes)
  - If `navigator.onLine`, trigger `syncPendingPhotos()` immediately
  - Call `onPhotoAdded()`

- [ ] **Step 2:** Update `PhotoThumbnail.tsx`:
- First try to load from IndexedDB queue (`getPhotoBlob`). If found, use `URL.createObjectURL(blob)` for the thumbnail.
- If not in queue, fall back to `getPhotoUrl` from Cloud Storage (current behavior).
- Clean up object URLs on unmount.

- [ ] **Step 3:** Start the sync listener on app mount. Find the app entry point (likely `src/App.tsx` or `src/main.tsx`) and call `startPhotoSyncListener()` in a useEffect.

- [ ] **Step 4:** Build, commit: `offline: integrate photo queue into capture and thumbnail display`

**Acceptance:** Photos are queued locally, thumbnails show from local blob, sync runs when online.

---

### Task 3: PWA service worker setup

**Files:**
- Modify: `vite.config.ts` (add VitePWA plugin)
- Create: `public/manifest.json` (if not exists) or update
- Modify: `src/main.tsx` (register service worker)

**Why:** PWA service worker caches app shell (HTML, CSS, JS) for instant offline load. Update banner notifies users of new versions.

- [ ] **Step 1:** Install vite-plugin-pwa: `pnpm add -D vite-plugin-pwa`

- [ ] **Step 2:** Update `vite.config.ts`:

```ts
import { VitePWA } from "vite-plugin-pwa"

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "prompt",
      workbox: {
        globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2}"],
        // Don't cache Firestore or Cloud Storage requests
        navigateFallback: "index.html",
        navigateFallbackDenylist: [/^\/__(\/|$)/],
      },
      manifest: {
        name: "KitchenBinder",
        short_name: "KitchenBinder",
        description: "Kitchen compliance made simple",
        theme_color: "#0d9488",
        background_color: "#fafafa",
        display: "standalone",
        start_url: "/",
        icons: [
          { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
        ],
      },
    }),
  ],
  // ... existing config
})
```

- [ ] **Step 3:** Create placeholder PWA icons. Create two simple PNG files: `public/icon-192.png` and `public/icon-512.png`. (Can be simple teal squares for now — proper branding later.)

Actually, generating icons requires image tools. Instead, check if icons already exist in `public/`. If not, skip the icon files — the PWA will work without them, just won't have home screen icons.

- [ ] **Step 4:** Add SW registration and update prompt to the app entry. In `src/main.tsx` (or wherever the app renders), add:

```ts
import { registerSW } from "virtual:pwa-register"

const updateSW = registerSW({
  onNeedRefresh() {
    // Show update banner — store in a global state or use an event
    if (confirm("An update is available. Reload to update?")) {
      updateSW(true)
    }
  },
})
```

- [ ] **Step 5:** Build, commit: `pwa: add service worker with app shell caching and update prompt`

**Acceptance:** Build passes. Service worker is generated in dist/. PWA manifest included.

---

### Task 4: Dashboard — greeting header and start/active shift cards

**Files:**
- Modify: `src/pages/ShiftPage.tsx` (major rewrite into dashboard layout)

**Why:** Transform the Shift tab from a bare shift launcher into a proper dashboard with greeting, contextual cards.

- [ ] **Step 1:** Read existing `ShiftPage.tsx`, `NamePromptCard.tsx`, `OpenShiftFlow.tsx`, `ActiveShiftView.tsx`

- [ ] **Step 2:** Rewrite `ShiftPage.tsx` as a dashboard:

**State management:**
- Load location, active shift (existing)
- Load recent shifts (last 3 closed, from `getClosedShifts(locationId, 3)`)
- Load credential alerts (from `getCredentialsForLocation(locationId)`, filter to expiring_soon/expired)

**Greeting header:**
- Time-based greeting using location timezone:
  ```ts
  function getGreeting(timezone: string): string {
    const hour = new Date().toLocaleString("en-US", { hour: "numeric", hour12: false, timeZone: timezone })
    const h = parseInt(hour)
    if (h >= 5 && h < 12) return "Good morning"
    if (h >= 12 && h < 17) return "Good afternoon"
    return "Good evening"
  }
  ```
- Line 1: "{greeting}, {displayName}" (omit name if empty)
- Line 2: Location name, or kitchen type label as fallback
- Settings gear icon top-right (owner only), navigates to `/settings`

**When shift is active:**
- Show **Active Shift Card** at top: template name, elapsed time (live `setInterval` counter), progress bar, "Continue" link → navigates to active shift view
- Do NOT show the full ActiveShiftView on the dashboard. Show only the card.
- The full ActiveShiftView should render when user taps "Continue" or navigates to it

Actually, looking at the current flow: ShiftPage currently renders ActiveShiftView inline. The PRD says "If a shift is currently active, the app opens directly to the active shift checklist." So we should keep the current behavior where the ShiftPage shows ActiveShiftView when a shift is active. The dashboard cards (greeting, credential alerts, recent shifts) only show when NO shift is active.

Revised approach:
- If active shift exists → render ActiveShiftView (same as now)
- If no active shift → render dashboard with greeting, cards

**Dashboard cards (no active shift):**

1. **Start Shift Card**: teal-50 bg, teal-600 left border. Shows template name + item count (if 1 template) or "Choose a checklist" (if multiple). Tap → calls existing shift open flow. Different from the current OpenShiftFlow which is a full page. Instead, show a compact card that navigates to the OpenShiftFlow or triggers it inline.

Actually, the simplest approach: keep the Start Shift card as a prominent button at the top that triggers the OpenShiftFlow dialog/flow when tapped. Below it, show the dashboard cards. The OpenShiftFlow component can be shown conditionally when the user taps "Start a Shift."

- [ ] **Step 3:** Add state: `showOpenShiftFlow: boolean`. When true, render OpenShiftFlow (existing component). When false, render dashboard cards.

- [ ] **Step 4:** Build, commit: `dashboard: add greeting header and start shift card`

**Acceptance:** Dashboard shows greeting, start shift card, and transitions to shift open/active views.

---

### Task 5: Dashboard — credential alerts and recent shifts

**Files:**
- Modify: `src/pages/ShiftPage.tsx` (add credential alert cards and recent shifts section)

**Why:** Surface credential warnings and recent shift history on the dashboard.

- [ ] **Step 1:** Add credential alert cards:
- Query credentials for location, filter to `expiring_soon` and `expired` (use client-side `computeCredentialStatus` for real-time accuracy)
- Show expired credentials card first (red-50 bg), then expiring (amber-50 bg)
- Each card shows: count + up to 2 specific entries (name + credential type + expiry). If more than 2, show "+N more"
- "View" link → navigates to `/credentials`
- Cards are non-dismissible

Credential type labels:
```ts
const CREDENTIAL_LABELS: Record<string, string> = {
  food_handler: "Food Handler Card",
  servsafe: "ServSafe Certificate",
  business_license: "Business License",
  health_permit: "Health Permit",
  other: "Other",
}
```

Need user display names for owner view — use `getUsersForLocation` to build userId→name map.

Staff view: only show own credentials.

- [ ] **Step 2:** Add recent shifts section:
- Show last 3 closed shifts from `getClosedShifts(locationId, 3)`
- Each row: relative date ("Today", "Yesterday", or formatted), completion fraction, photo count with camera icon, flagged count with flag icon (only if > 0)
- "See all history" link → navigates to `/history`
- Empty state: "No shifts yet. Start your first shift to begin building your compliance record."

- [ ] **Step 3:** Card ordering on dashboard:
  1. Start Shift Card (or hidden when in open-shift flow)
  2. Name Prompt Card (existing, owner only, if location name empty)
  3. Credential Alert Cards (expired first, then expiring)
  4. Recent Shifts Summary

- [ ] **Step 4:** Build, commit: `dashboard: add credential alerts and recent shifts summary`

**Acceptance:** Dashboard shows credential warnings, recent shifts, all cards in correct order.

---

### Task 6: Router cleanup and final verification

**Files:**
- Modify: `src/router/index.tsx` (ensure AppShell wraps pages if not already)
- Verify all routes and builds

**Why:** Ensure consistent navigation, all routes work, both client and functions build.

- [ ] **Step 1:** Verify the router structure — confirm ShiftPage is the dashboard and ActiveShiftView renders within it when a shift is active. The `/shift` route should remain as-is.

- [ ] **Step 2:** Full build verification:
  - `pnpm run build` for client
  - `cd functions && npm run build` for functions

- [ ] **Step 3:** Commit plan doc and any remaining changes: `docs: add Phase 5 plan; final route cleanup`

- [ ] **Step 4:** Verify clean git status

**Acceptance:** All routes resolve, both builds pass, clean working tree.
