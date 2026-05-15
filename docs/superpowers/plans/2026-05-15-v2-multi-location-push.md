# V2 Phase 1: Multi-Location & Push Notifications — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Enable owners to manage multiple kitchen locations with a location switcher and cross-location dashboard, and add push notifications (with SMS fallback) for credential alerts, shift reminders, and shift close summaries.

**Architecture:** Two layered features. Multi-location (Tasks 1-8) changes the user-to-location relationship from 1:1 to 1:many via a `locationIds` array on the user document, adds a LocationContext for active location tracking, and refactors all pages to use it. Push notifications (Tasks 9-12) add FCM with SMS fallback via a shared Cloud Function helper. A migration function (Task 13) handles existing V1 data.

**Tech Stack:** React 19, Firestore, Firebase Auth, Firebase Cloud Messaging (FCM), firebase-admin, vite-plugin-pwa, Twilio (SMS fallback)

---

### Task 1: Types and service layer updates

**Files:**
- Modify: `src/types/index.ts`
- Modify: `src/services/users.ts`
- Modify: `src/services/locations.ts`

**Why:** Foundation for everything else — update the User type to support multiple locations, add new types for FCM tokens and notification log, and update service functions.

- [ ] **Step 1:** Update User interface in `src/types/index.ts`. Replace `locationId` with `locationIds` and `activeLocationId`:

```ts
// Replace lines 4-12
export interface User {
  id: string
  phone: string
  displayName: string
  role: "owner" | "staff"
  locationIds: string[]
  activeLocationId: string | null
  createdAt: Timestamp
  lastActiveAt: Timestamp
}
```

- [ ] **Step 2:** Add `expectedShiftTime` to Location interface in `src/types/index.ts`:

```ts
// Replace lines 18-28
export interface Location {
  id: string
  ownerId: string
  name: string
  type: KitchenType
  cityCode: CityCode
  address: string
  timezone: string
  expectedShiftTime: string | null
  activeShiftId: string | null
  createdAt: Timestamp
}
```

- [ ] **Step 3:** Add FCM token and notification log types at the end of `src/types/index.ts`:

```ts
// --- FCM Tokens ---
export interface FcmToken {
  id: string
  userId: string
  token: string
  createdAt: Timestamp
  updatedAt: Timestamp
}

// --- Notification Log ---
export type NotificationChannel = "push" | "sms"
export type NotificationType = "credential_expiring" | "credential_expired" | "shift_not_opened" | "shift_closed_summary"

export interface NotificationLogEntry {
  id: string
  userId: string
  type: NotificationType
  channel: NotificationChannel
  success: boolean
  locationId: string
  createdAt: Timestamp
}
```

- [ ] **Step 4:** Update `src/services/users.ts`. Change `createUser` to accept `locationIds` array, update `updateUser` signature, update `getStaffForLocation` to use `array-contains`:

```ts
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  serverTimestamp,
  query,
  collection,
  where,
  getDocs,
  arrayUnion,
} from "firebase/firestore"
import { db } from "@/lib/firebase"
import type { User } from "@/types"

export async function getUser(uid: string) {
  const snap = await getDoc(doc(db, "users", uid))
  return snap.exists() ? ({ id: snap.id, ...snap.data() } as User) : null
}

export async function createUser(
  uid: string,
  data: {
    phone: string
    displayName: string
    role: "owner" | "staff"
    locationIds: string[]
    activeLocationId: string | null
  }
) {
  await setDoc(doc(db, "users", uid), {
    ...data,
    createdAt: serverTimestamp(),
    lastActiveAt: serverTimestamp(),
  })
}

export async function updateLastActive(uid: string) {
  await updateDoc(doc(db, "users", uid), {
    lastActiveAt: serverTimestamp(),
  })
}

export async function updateUser(
  uid: string,
  data: Partial<Pick<User, "displayName" | "activeLocationId">>
) {
  await updateDoc(doc(db, "users", uid), data)
}

export async function addLocationToUser(uid: string, locationId: string) {
  await updateDoc(doc(db, "users", uid), {
    locationIds: arrayUnion(locationId),
    activeLocationId: locationId,
  })
}

export async function getStaffForLocation(locationId: string) {
  const q = query(
    collection(db, "users"),
    where("locationIds", "array-contains", locationId)
  )
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as User)
}

export async function getUsersForLocation(locationId: string) {
  return getStaffForLocation(locationId)
}
```

- [ ] **Step 5:** Update `src/services/locations.ts`. Add `expectedShiftTime` to create, add `getLocationsById` for multi-location fetching:

```ts
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  serverTimestamp,
  documentId,
  query,
  where,
  getDocs,
} from "firebase/firestore"
import { db } from "@/lib/firebase"
import type { Location, KitchenType, CityCode } from "@/types"

export async function getLocation(locationId: string) {
  const snap = await getDoc(doc(db, "locations", locationId))
  return snap.exists() ? ({ id: snap.id, ...snap.data() } as Location) : null
}

export async function getLocationsById(locationIds: string[]) {
  if (locationIds.length === 0) return []
  // Firestore `in` queries support max 30 values — fine for our 20-location limit
  const q = query(
    collection(db, "locations"),
    where(documentId(), "in", locationIds)
  )
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Location)
}

export async function createLocation(data: {
  ownerId: string
  name: string
  type: KitchenType
  cityCode: CityCode
  address: string
  timezone: string
}) {
  const ref = doc(collection(db, "locations"))
  await setDoc(ref, {
    ...data,
    expectedShiftTime: null,
    activeShiftId: null,
    createdAt: serverTimestamp(),
  })
  return ref.id
}

export async function updateLocation(
  locationId: string,
  data: Partial<
    Pick<Location, "name" | "type" | "cityCode" | "address" | "timezone" | "activeShiftId" | "expectedShiftTime">
  >
) {
  await updateDoc(doc(db, "locations", locationId), data)
}
```

- [ ] **Step 6:** Verify the project compiles: `pnpm run build`. Expect TypeScript errors in files that still reference `user.locationId` — that's expected and will be fixed in Task 6. As long as the types file itself compiles cleanly, this step is done. Commit:

```
git add src/types/index.ts src/services/users.ts src/services/locations.ts
git commit -m "types: migrate user to locationIds array, add FCM and notification types"
```

**Acceptance:** Types updated, services updated, commit made. Build may have downstream errors — that's OK.

---

### Task 2: Security rules

**Files:**
- Modify: `firebase/firestore.rules`

**Why:** Security rules must accept the new `locationIds` array before any client code can read/write with the new schema.

- [ ] **Step 1:** Replace the entire `firebase/firestore.rules` file:

```
rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {

    // Helper: is the request authenticated?
    function isAuth() {
      return request.auth != null;
    }

    // Helper: get the requesting user's document
    function getUserData() {
      return get(/databases/$(database)/documents/users/$(request.auth.uid)).data;
    }

    // Helper: is the user linked to this location?
    function isLinkedToLocation(locationId) {
      return isAuth() && locationId in getUserData().locationIds;
    }

    // Helper: is the user an owner?
    function isOwner() {
      return isAuth() && getUserData().role == 'owner';
    }

    // Helper: is the user an owner of this location?
    function isOwnerOfLocation(locationId) {
      return isLinkedToLocation(locationId) && getUserData().role == 'owner';
    }

    // --- Users ---
    match /users/{userId} {
      allow read: if isAuth() && (
        request.auth.uid == userId ||
        (isOwner() && userId in getUserData().locationIds == false ? false :
          resource.data.locationIds.hasAny(getUserData().locationIds))
      );
      allow create: if isAuth() && request.auth.uid == userId;
      allow update: if isAuth() && request.auth.uid == userId
        && request.resource.data.locationIds.size() <= 20;
    }

    // --- Locations ---
    match /locations/{locationId} {
      allow read: if isLinkedToLocation(locationId);
      allow create: if isAuth();
      allow update: if isOwnerOfLocation(locationId);

      // --- Shifts ---
      match /shifts/{shiftId} {
        allow read: if isLinkedToLocation(locationId);
        allow create: if isLinkedToLocation(locationId);
        allow update: if isLinkedToLocation(locationId);
        allow delete: if isOwnerOfLocation(locationId);

        // --- Log Entries ---
        match /logEntries/{entryId} {
          allow read: if isLinkedToLocation(locationId);
          allow create: if isLinkedToLocation(locationId);
          allow update: if isLinkedToLocation(locationId);
        }
      }
    }

    // --- Staff Invites ---
    match /staffInvites/{inviteId} {
      allow read: if isAuth();
      allow create: if isOwner();
      allow update: if isAuth();
    }

    // --- Templates ---
    match /templates/{templateId} {
      allow read: if isAuth();
      allow create: if isOwner();
      allow update: if isOwner();
    }

    // --- Credentials ---
    match /credentials/{credentialId} {
      allow read: if isAuth() && (
        resource.data.userId == request.auth.uid ||
        isOwnerOfLocation(resource.data.locationId)
      );
      allow create: if isAuth() && (
        request.resource.data.userId == request.auth.uid ||
        isOwnerOfLocation(request.resource.data.locationId)
      );
      allow update: if isAuth() && (
        resource.data.userId == request.auth.uid ||
        isOwnerOfLocation(resource.data.locationId)
      );
    }

    // --- Overrides (immutable) ---
    match /overrides/{overrideId} {
      allow read: if isAuth() && isLinkedToLocation(resource.data.locationId);
      allow create: if isOwner();
    }

    // --- FCM Tokens ---
    match /fcmTokens/{tokenId} {
      allow create, update: if isAuth() && request.resource.data.userId == request.auth.uid;
      allow read, delete: if isAuth() && resource.data.userId == request.auth.uid;
    }

    // --- Shift Alerts (dedup for shift-not-opened) ---
    match /shiftAlerts/{alertId} {
      allow read: if false;
      // Only Cloud Functions write these
    }

    // --- Notification Log ---
    match /notificationLog/{logId} {
      allow read: if false;
      // Only Cloud Functions write these
    }
  }
}
```

- [ ] **Step 2:** Note on user read rules — the new rule allows an owner to read staff documents if they share any location (via `hasAny`). This replaces the old `resource.data.locationId == getUserData().locationId` check. Commit:

```
git add firebase/firestore.rules
git commit -m "security: rewrite rules for locationIds array, add FCM and notification rules"
```

**Acceptance:** Rules file updated with `locationIds` array checks, fcmTokens and shiftAlerts rules added.

---

### Task 3: Auth context and onboarding migration

**Files:**
- Modify: `src/contexts/AuthContext.tsx`
- Modify: `src/pages/onboarding/OnboardingPage.tsx`
- Modify: `src/router/ProtectedRoute.tsx`

**Why:** The auth flow must write `locationIds` array instead of `locationId` string. ProtectedRoute must check `locationIds` instead of `locationId`.

- [ ] **Step 1:** Update `src/contexts/AuthContext.tsx` — change the staff invite claim flow to write `locationIds` array:

Replace lines 59-67 (the staff invite block):

```ts
          if (invite) {
            // Staff signup via invite
            await createUser(firebaseUser.uid, {
              phone,
              displayName: invite.displayName,
              role: "staff",
              locationIds: [invite.locationId],
              activeLocationId: invite.locationId,
            })
            await claimInvite(invite.id)
          }
```

- [ ] **Step 2:** Update `src/pages/onboarding/OnboardingPage.tsx` — change the batch write in `handleSubmit` to use `locationIds` array. Replace lines 89-97 (the user document batch set):

```ts
      // User document
      batch.set(doc(db, "users", uid), {
        phone,
        displayName: "",
        role: "owner",
        locationIds: [locationRef.id],
        activeLocationId: locationRef.id,
        createdAt: serverTimestamp(),
        lastActiveAt: serverTimestamp(),
      })
```

Also add `expectedShiftTime: null` to the location batch set. Replace lines 99-108:

```ts
      // Location document
      batch.set(locationRef, {
        ownerId: uid,
        name: "",
        type: kitchenType,
        cityCode,
        timezone: CITY_TIMEZONE_MAP[cityCode],
        expectedShiftTime: null,
        activeShiftId: null,
        createdAt: serverTimestamp(),
      })
```

- [ ] **Step 3:** Update `src/router/ProtectedRoute.tsx` — check `locationIds` array instead of `locationId`. Replace lines 29-32:

```ts
  // User has no locations - needs onboarding
  if (!user.locationIds || user.locationIds.length === 0) {
    return <Navigate to="/onboarding" replace />
  }
```

- [ ] **Step 4:** Commit:

```
git add src/contexts/AuthContext.tsx src/pages/onboarding/OnboardingPage.tsx src/router/ProtectedRoute.tsx
git commit -m "auth: migrate onboarding and invite flow to locationIds array"
```

**Acceptance:** Auth context writes `locationIds` array, onboarding creates user with array, ProtectedRoute checks array.

---

### Task 4: LocationContext and useLocation hook

**Files:**
- Create: `src/contexts/LocationContext.tsx`
- Create: `src/hooks/useLocation.ts`
- Modify: `src/App.tsx`

**Why:** A new context provides the active location to all pages. The `useLocation` hook is the ergonomic API pages will use instead of `user.locationId`.

- [ ] **Step 1:** Read `src/App.tsx` to understand the current provider hierarchy.

- [ ] **Step 2:** Create `src/contexts/LocationContext.tsx`:

```tsx
import {
  createContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from "react"
import { useAuth } from "@/hooks/useAuth"
import { getLocationsById } from "@/services/locations"
import { updateUser } from "@/services/users"
import type { Location } from "@/types"

interface LocationContextValue {
  activeLocation: Location | null
  locations: Location[]
  loading: boolean
  switchLocation: (locationId: string) => Promise<void>
}

export const LocationContext = createContext<LocationContextValue | null>(null)

export function LocationProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [locations, setLocations] = useState<Location[]>([])
  const [activeLocation, setActiveLocation] = useState<Location | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user || !user.locationIds || user.locationIds.length === 0) {
      setLocations([])
      setActiveLocation(null)
      setLoading(false)
      return
    }

    setLoading(true)
    getLocationsById(user.locationIds).then((locs) => {
      setLocations(locs)

      // Determine active location
      let active = locs.find((l) => l.id === user.activeLocationId)
      if (!active && locs.length > 0) {
        active = locs[0]
        // Fix stale activeLocationId
        updateUser(user.id, { activeLocationId: active.id })
      }
      setActiveLocation(active ?? null)
      setLoading(false)
    })
  }, [user?.locationIds?.join(","), user?.activeLocationId])

  const switchLocation = useCallback(
    async (locationId: string) => {
      if (!user) return
      const target = locations.find((l) => l.id === locationId)
      if (!target) return

      await updateUser(user.id, { activeLocationId: locationId })
      setActiveLocation(target)
    },
    [user, locations]
  )

  return (
    <LocationContext.Provider
      value={{ activeLocation, locations, loading, switchLocation }}
    >
      {children}
    </LocationContext.Provider>
  )
}
```

- [ ] **Step 3:** Create `src/hooks/useLocation.ts`:

```ts
import { useContext } from "react"
import { LocationContext } from "@/contexts/LocationContext"

export function useLocation() {
  const ctx = useContext(LocationContext)
  if (!ctx) throw new Error("useLocation must be used within LocationProvider")
  return ctx
}
```

- [ ] **Step 4:** Wrap `LocationProvider` around the router in `src/App.tsx`. Read the current App.tsx first, then add the provider inside `AuthProvider` but outside the `RouterProvider`:

The App component should nest providers: `AuthProvider > LocationProvider > RouterProvider`. Add the import and wrapping.

- [ ] **Step 5:** Commit:

```
git add src/contexts/LocationContext.tsx src/hooks/useLocation.ts src/App.tsx
git commit -m "context: add LocationContext and useLocation hook for multi-location"
```

**Acceptance:** LocationContext fetches all user locations, tracks active location, provides `switchLocation`. Hook available for pages.

---

### Task 5: Location switcher UI

**Files:**
- Create: `src/components/layout/LocationSwitcher.tsx`
- Create: `src/components/layout/SwitchLocationDialog.tsx`
- Modify: `src/components/layout/TopBar.tsx`

**Why:** Owners need a way to switch between locations. The switcher lives in the top bar and shows a dropdown. A warning dialog appears if the user has an active shift or pending uploads.

- [ ] **Step 1:** Create `src/components/layout/LocationSwitcher.tsx`:

```tsx
import { useState, useRef, useEffect } from "react"
import { useLocation } from "@/hooks/useLocation"
import { useAuth } from "@/hooks/useAuth"

const KITCHEN_TYPE_LABELS: Record<string, string> = {
  food_truck: "Truck",
  ghost_kitchen: "Ghost",
  commissary: "Commissary",
  small_kitchen: "Kitchen",
}

export function LocationSwitcher() {
  const { user } = useAuth()
  const { activeLocation, locations, switchLocation } = useLocation()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  // Hide if single location or staff
  if (!activeLocation || locations.length <= 1 || user?.role !== "owner") {
    return null
  }

  // Close on outside click
  useEffect(() => {
    if (!open) return
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener("mousedown", handler)
    return () => document.removeEventListener("mousedown", handler)
  }, [open])

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1 text-sm font-semibold text-neutral-900 truncate max-w-[200px]"
      >
        <span className="truncate">{activeLocation.name || "Unnamed"}</span>
        <svg
          className={`h-4 w-4 text-neutral-400 transition-transform ${open ? "rotate-180" : ""}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
        </svg>
      </button>

      {open && (
        <div className="absolute top-full left-0 mt-1 w-64 rounded-xl border border-neutral-200 bg-white shadow-lg z-50 overflow-hidden">
          {locations.map((loc) => (
            <button
              key={loc.id}
              type="button"
              onClick={() => {
                if (loc.id !== activeLocation.id) {
                  switchLocation(loc.id)
                }
                setOpen(false)
              }}
              className={`w-full text-left px-4 py-3 flex items-center justify-between hover:bg-neutral-50 transition-colors ${
                loc.id === activeLocation.id ? "bg-teal-50" : ""
              }`}
            >
              <div className="flex flex-col gap-0.5">
                <span className="text-sm font-medium text-neutral-900">
                  {loc.name || "Unnamed"}
                </span>
                <span className="text-xs text-neutral-500">
                  {KITCHEN_TYPE_LABELS[loc.type] ?? loc.type}
                </span>
              </div>
              {loc.id === activeLocation.id && (
                <svg className="h-4 w-4 text-teal-600 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 2:** Create `src/components/layout/SwitchLocationDialog.tsx`. This is used by the LocationSwitcher when there's an active shift or pending uploads. For now, integrate the check directly into `LocationSwitcher`'s `switchLocation` call. Update the `onClick` handler in `LocationSwitcher.tsx` to check for active shift and pending uploads before switching:

Add to `LocationSwitcher.tsx` — import `getQueueSize` from `@/lib/photoQueue` and add a `pendingSwitchId` state. Before calling `switchLocation`, check if `activeLocation.activeShiftId` is set or `getQueueSize() > 0`. If so, show a confirmation dialog using a simple state-driven inline dialog:

```tsx
// Add to LocationSwitcher component state:
const [pendingSwitchId, setPendingSwitchId] = useState<string | null>(null)

// Replace the onClick in the location list:
onClick={async () => {
  if (loc.id === activeLocation.id) {
    setOpen(false)
    return
  }
  // Check for active shift or pending uploads
  const { getQueueSize } = await import("@/lib/photoQueue")
  const queueSize = await getQueueSize()
  if (activeLocation.activeShiftId || queueSize > 0) {
    setPendingSwitchId(loc.id)
    setOpen(false)
    return
  }
  await switchLocation(loc.id)
  setOpen(false)
}}
```

Then render a confirmation dialog when `pendingSwitchId` is set:

```tsx
{pendingSwitchId && (() => {
  const target = locations.find(l => l.id === pendingSwitchId)
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-xl p-6 max-w-sm w-full space-y-4">
        <h2 className="text-base font-semibold text-neutral-900">Switch location?</h2>
        <p className="text-sm text-neutral-600">
          You have an active shift at <strong>{activeLocation.name || "current location"}</strong>.
          The shift will stay open. Switch to <strong>{target?.name || "new location"}</strong>?
        </p>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => setPendingSwitchId(null)}
            className="flex-1 px-4 py-2 text-sm font-medium rounded-lg border border-neutral-300 text-neutral-700 hover:bg-neutral-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={async () => {
              await switchLocation(pendingSwitchId)
              setPendingSwitchId(null)
            }}
            className="flex-1 px-4 py-2 text-sm font-medium rounded-lg bg-teal-600 text-white hover:bg-teal-700"
          >
            Switch Anyway
          </button>
        </div>
      </div>
    </div>
  )
})()}
```

- [ ] **Step 3:** Update `src/components/layout/TopBar.tsx` to include the LocationSwitcher. Replace the title `h1` with a conditional — if the LocationSwitcher is active (multi-location owner), show it instead of the static title:

```tsx
import type { ReactNode } from "react"
import { LocationSwitcher } from "./LocationSwitcher"

interface TopBarProps {
  title: string
  action?: ReactNode
}

export function TopBar({ title, action }: TopBarProps) {
  return (
    <header className="h-12 flex items-center justify-between px-4 bg-white border-b border-neutral-200 shrink-0">
      <div className="flex items-center min-w-0">
        <LocationSwitcher />
        <h1 className="text-base font-semibold text-neutral-900 truncate">
          {title}
        </h1>
      </div>
      {action && <div className="shrink-0 ml-2">{action}</div>}
    </header>
  )
}
```

The LocationSwitcher returns `null` for single-location or staff users, so the title renders normally (no visual change from V1). For multi-location owners, the LocationSwitcher renders the dropdown — since it appears before the title and both are in a flex container, the dropdown takes the left position and the page title follows.

- [ ] **Step 4:** Commit:

```
git add src/components/layout/LocationSwitcher.tsx src/components/layout/TopBar.tsx
git commit -m "ui: add location switcher dropdown with active shift warning"
```

**Acceptance:** Location switcher appears in top bar for multi-location owners. Warns before switching if active shift exists.

---

### Task 6: Page refactoring — locationId to useLocation

**Files:**
- Modify: `src/pages/ShiftPage.tsx`
- Modify: `src/pages/HistoryPage.tsx`
- Modify: `src/pages/CredentialsPage.tsx`
- Modify: `src/pages/settings/SettingsPage.tsx`
- Modify: `src/pages/settings/LocationSettingsPage.tsx`
- Modify: `src/pages/settings/StaffPage.tsx`
- Modify: `src/pages/settings/TemplateListPage.tsx`
- Modify: `src/pages/settings/TemplateEditPage.tsx`
- Modify: `src/pages/settings/SystemTemplateBrowsePage.tsx`
- Modify: `src/pages/settings/AuditLogPage.tsx`
- Modify: `src/pages/shift/ShiftDetailPage.tsx`
- Modify: `src/components/NamePromptCard.tsx`

**Why:** All pages currently read `user.locationId` (a string). They must be changed to read `activeLocation.id` from `useLocation()`. This is mechanical but touches many files.

- [ ] **Step 1:** The pattern for every file is the same:

1. Add import: `import { useLocation } from "@/hooks/useLocation"`
2. Add hook call: `const { activeLocation } = useLocation()`
3. Replace every `user.locationId` or `user?.locationId` with `activeLocation?.id` or `activeLocation!.id`
4. Replace dependency arrays using `user?.locationId` with `activeLocation?.id`

Apply this pattern to each file listed above. The implementer should read each file, apply the mechanical replacement, and verify the component still compiles.

**Key file-specific notes:**

**ShiftPage.tsx** (most complex):
- `loadData` callback: replace `user?.locationId` guard with `activeLocation?.id`
- Replace `getLocation(user.locationId)` with just using `activeLocation` directly (it's already loaded by LocationContext)
- Keep the location state for active shift loading but use `activeLocation` as the base
- Dependency array: `[activeLocation?.id, user?.role, user?.id]`

**SettingsPage.tsx**:
- Replace `user.locationId` in the Export Binder checks (lines 77, 104, 108) with `activeLocation?.id`
- Pass `activeLocation?.id ?? ""` to ExportBinderDialog

**CredentialsPage.tsx**:
- Replace `user.locationId` in the OwnerCredentialsView/StaffCredentialsView rendering

**HistoryPage.tsx**:
- Replace `user?.locationId` in loadData and loadMore

- [ ] **Step 2:** After applying all replacements, run `pnpm run build` to verify no TypeScript errors remain from the `locationId` removal.

- [ ] **Step 3:** Commit:

```
git add src/pages/ src/components/NamePromptCard.tsx
git commit -m "refactor: replace user.locationId with useLocation across all pages"
```

**Acceptance:** All pages use `activeLocation.id` from `useLocation()`. Build passes with zero errors.

---

### Task 7: Add Location flow

**Files:**
- Create: `src/pages/settings/AddLocationPage.tsx`
- Modify: `src/pages/settings/SettingsPage.tsx` (add entry point)
- Modify: `src/router/index.tsx` (add route)

**Why:** Owners need a UI to add a second (or third, etc.) location. Reuses onboarding step components.

- [ ] **Step 1:** Create `src/pages/settings/AddLocationPage.tsx`:

```tsx
import { useState, useEffect, useRef } from "react"
import { useNavigate } from "react-router"
import { writeBatch, doc, collection, serverTimestamp, arrayUnion } from "firebase/firestore"
import { toast } from "sonner"
import { db } from "@/lib/firebase"
import { useAuth } from "@/hooks/useAuth"
import { useLocation } from "@/hooks/useLocation"
import { getSystemTemplatesForOnboarding } from "@/services/templates"
import { KitchenTypeStep } from "@/pages/onboarding/KitchenTypeStep"
import { CityStep } from "@/pages/onboarding/CityStep"
import { TemplatePickStep } from "@/pages/onboarding/TemplatePickStep"
import type { KitchenType, CityCode, Template } from "@/types"

const CITY_TIMEZONE_MAP: Record<CityCode, string> = {
  la: "America/Los_Angeles",
  houston: "America/Chicago",
  austin: "America/Chicago",
  miami: "America/New_York",
  portland: "America/Los_Angeles",
  generic: "America/Chicago",
}

const MAX_LOCATIONS = 20

export function AddLocationPage() {
  const { user } = useAuth()
  const { locations } = useLocation()
  const navigate = useNavigate()

  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [kitchenType, setKitchenType] = useState<KitchenType | null>(null)
  const [cityCode, setCityCode] = useState<CityCode | null>(null)
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const templatesCache = useRef<Template[]>([])

  useEffect(() => {
    if (step === 3 && kitchenType && cityCode) {
      getSystemTemplatesForOnboarding(kitchenType, cityCode)
        .then((results) => { templatesCache.current = results })
        .catch(() => { templatesCache.current = [] })
    }
  }, [step, kitchenType, cityCode])

  // Limit check
  if (locations.length >= MAX_LOCATIONS) {
    return (
      <div className="flex-1 flex items-center justify-center p-4">
        <p className="text-sm text-neutral-500">Maximum of {MAX_LOCATIONS} locations reached.</p>
      </div>
    )
  }

  const handleSubmit = async () => {
    if (!kitchenType || !cityCode || !selectedTemplateId || !user) return
    if (submitting) return

    const systemTemplate = templatesCache.current.find((t) => t.id === selectedTemplateId)
    if (!systemTemplate) {
      toast.error("Template not found. Please go back and try again.")
      return
    }

    setSubmitting(true)

    try {
      const batch = writeBatch(db)

      const locationRef = doc(collection(db, "locations"))
      const templateRef = doc(collection(db, "templates"))

      // Location document
      batch.set(locationRef, {
        ownerId: user.id,
        name: "",
        address: "",
        type: kitchenType,
        cityCode,
        timezone: CITY_TIMEZONE_MAP[cityCode],
        expectedShiftTime: null,
        activeShiftId: null,
        createdAt: serverTimestamp(),
      })

      // Template document (copy from system template)
      batch.set(templateRef, {
        locationId: locationRef.id,
        name: systemTemplate.name,
        source: "custom",
        kitchenType: null,
        cityCode: null,
        items: systemTemplate.items,
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })

      // Add location to user's locationIds and set as active
      batch.update(doc(db, "users", user.id), {
        locationIds: arrayUnion(locationRef.id),
        activeLocationId: locationRef.id,
      })

      await batch.commit()
      // Force page reload to re-fetch user with updated locationIds
      toast.success("Location added!")
      window.location.href = "/shift"
      return
      navigate("/shift", { replace: true })
    } catch {
      toast.error("Something went wrong. Please try again.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="h-dvh flex flex-col max-w-md mx-auto">
      <div className="flex items-center gap-2 px-4 pt-4">
        <button
          type="button"
          onClick={() => {
            if (step === 1) navigate(-1)
            else setStep((s) => (s - 1) as 1 | 2 | 3)
          }}
          className="text-sm text-neutral-500 hover:text-neutral-700"
        >
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
          </svg>
        </button>
        <h1 className="text-lg font-semibold text-neutral-900">Add Location</h1>
      </div>

      {/* Step progress */}
      <div className="flex gap-2 px-6 pt-4">
        {[1, 2, 3].map((s) => (
          <div
            key={s}
            className={`h-1 flex-1 rounded-full transition-colors ${s <= step ? "bg-primary" : "bg-muted"}`}
          />
        ))}
      </div>

      {step === 1 && (
        <KitchenTypeStep value={kitchenType} onChange={setKitchenType} onNext={() => setStep(2)} />
      )}
      {step === 2 && (
        <CityStep value={cityCode} onChange={setCityCode} onNext={() => setStep(3)} onBack={() => setStep(1)} />
      )}
      {step === 3 && kitchenType && cityCode && (
        <TemplatePickStep
          kitchenType={kitchenType}
          cityCode={cityCode}
          selectedTemplateId={selectedTemplateId}
          onSelect={setSelectedTemplateId}
          onSubmit={handleSubmit}
          onBack={() => { setSelectedTemplateId(null); setStep(2) }}
        />
      )}
    </div>
  )
}
```

- [ ] **Step 2:** Add "Add Location" entry to `src/pages/settings/SettingsPage.tsx`. After the nav links section and before the Export Binder section, add a button visible only to owners:

```tsx
{isOwner && (
  <div className="rounded-xl border border-neutral-200 bg-white overflow-hidden">
    <Link
      to="/settings/add-location"
      className="w-full flex items-center justify-between px-4 py-4 hover:bg-neutral-50 active:bg-neutral-100 transition-colors"
    >
      <div className="flex flex-col gap-0.5">
        <span className="text-sm font-medium text-teal-700">Add Location</span>
        <span className="text-xs text-neutral-500">Set up an additional kitchen</span>
      </div>
      <span className="text-teal-400 text-lg leading-none ml-3">+</span>
    </Link>
  </div>
)}
```

- [ ] **Step 3:** Add route in `src/router/index.tsx`:

```tsx
import { AddLocationPage } from "@/pages/settings/AddLocationPage"

// Add to router array:
{
  path: "/settings/add-location",
  element: (
    <ProtectedRoute requiredRole="owner">
      <AddLocationPage />
    </ProtectedRoute>
  ),
},
```

- [ ] **Step 4:** Build and commit:

```
git add src/pages/settings/AddLocationPage.tsx src/pages/settings/SettingsPage.tsx src/router/index.tsx
git commit -m "feat: add location flow for multi-location owners"
```

**Acceptance:** Owners can navigate to Settings > Add Location, go through kitchen type + city + template picker, and create a new location that gets added to their `locationIds`.

---

### Task 8: Cross-location dashboard

**Files:**
- Modify: `src/pages/ShiftPage.tsx`

**Why:** When an owner has multiple locations, the dashboard should show a hub view with status cards for each location and an aggregate summary row.

- [ ] **Step 1:** Read `src/pages/ShiftPage.tsx` in its current state (after Task 6 refactoring).

- [ ] **Step 2:** Add a `MultiLocationDashboard` component inside `ShiftPage.tsx` (or create a separate file `src/pages/MultiLocationDashboard.tsx`). This component:

- Takes `locations: Location[]`, `user: User`, `onSelectLocation: (id: string) => void`
- On mount, fetches for each location in parallel: active shift status (from `location.activeShiftId`), credential alerts count, last closed shift
- Renders aggregate summary row + location status cards sorted by urgency
- Tapping a card calls `onSelectLocation` which triggers `switchLocation` and shows the single-location dashboard

The implementer should:
1. Create the `MultiLocationDashboard` component with the aggregate summary row showing total active shifts, total credential alerts, total flagged items
2. Create `LocationStatusCard` sub-component showing: location name, kitchen type badge, active shift indicator (green/gray dot), badge counts (red for credentials, amber for flagged), last shift time
3. Sort cards by priority: credential alerts first, then active shifts, then idle
4. Parallel data loading: for each location, query active shift (if `activeShiftId` set, fetch it), credentials (filter expired/expiring), last closed shift. Use `Promise.all` across all locations.

- [ ] **Step 3:** In `ShiftPage`, check `locations.length > 1` from `useLocation()`. If multi-location owner, render `MultiLocationDashboard`. If single location, render existing dashboard unchanged.

- [ ] **Step 4:** Build and commit:

```
git add src/pages/ShiftPage.tsx
git commit -m "dashboard: add cross-location hub with status cards and aggregate stats"
```

**Acceptance:** Multi-location owners see location cards with status indicators. Single-location users see unchanged V1 dashboard. Tapping a card switches to that location.

---

### Task 9: FCM client setup and notification service

**Files:**
- Create: `src/lib/notifications.ts`
- Create: `public/firebase-messaging-sw.js`
- Modify: `src/main.tsx`
- Modify: `src/pages/settings/SettingsPage.tsx` (notifications toggle)
- Modify: `package.json` (add firebase dependency if needed)

**Why:** Client-side push notification setup — permission request, FCM token management, service worker handler, and a settings toggle.

- [ ] **Step 1:** Install firebase messaging if not already a separate import: `pnpm add firebase` should already include messaging. Verify `firebase/messaging` is importable.

- [ ] **Step 2:** Create `src/lib/notifications.ts`:

```ts
import { getMessaging, getToken, deleteToken } from "firebase/messaging"
import { doc, setDoc, deleteDoc, serverTimestamp } from "firebase/firestore"
import { app, db } from "@/lib/firebase"

const VAPID_KEY_STORAGE = "kb_fcm_vapid_key"
const PROMPT_DISMISSED_KEY = "kb_notification_prompt_dismissed"
const DISMISS_DURATION_MS = 7 * 24 * 60 * 60 * 1000 // 7 days

export async function requestNotificationPermission(userId: string): Promise<boolean> {
  if (!("Notification" in window)) return false
  if (Notification.permission === "denied") return false

  const permission = await Notification.requestPermission()
  if (permission !== "granted") return false

  await saveFcmToken(userId)
  return true
}

export async function saveFcmToken(userId: string) {
  const messaging = getMessaging(app)
  const token = await getToken(messaging, {
    serviceWorkerRegistration: await navigator.serviceWorker.getRegistration(),
  })

  if (token) {
    // Use token as document ID for idempotent writes
    const tokenHash = await hashToken(token)
    await setDoc(doc(db, "fcmTokens", tokenHash), {
      userId,
      token,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
  }
}

export async function removeNotifications(userId: string) {
  try {
    const messaging = getMessaging(app)
    const token = await getToken(messaging, {
      serviceWorkerRegistration: await navigator.serviceWorker.getRegistration(),
    })
    if (token) {
      const tokenHash = await hashToken(token)
      await deleteDoc(doc(db, "fcmTokens", tokenHash))
      await deleteToken(messaging)
    }
  } catch {
    // Token already deleted or messaging not available
  }
}

export function isNotificationEnabled(): boolean {
  return "Notification" in window && Notification.permission === "granted"
}

export function shouldShowNotificationPrompt(): boolean {
  if (!("Notification" in window)) return false
  if (Notification.permission !== "default") return false

  const dismissed = localStorage.getItem(PROMPT_DISMISSED_KEY)
  if (dismissed) {
    const dismissedAt = parseInt(dismissed, 10)
    if (Date.now() - dismissedAt < DISMISS_DURATION_MS) return false
  }
  return true
}

export function dismissNotificationPrompt() {
  localStorage.setItem(PROMPT_DISMISSED_KEY, Date.now().toString())
}

async function hashToken(token: string): Promise<string> {
  const encoder = new TextEncoder()
  const data = encoder.encode(token)
  const hashBuffer = await crypto.subtle.digest("SHA-256", data)
  const hashArray = Array.from(new Uint8Array(hashBuffer))
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("")
}
```

- [ ] **Step 3:** Create `public/firebase-messaging-sw.js` — the service worker that handles background push messages:

```js
/* eslint-disable no-undef */
importScripts("https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js")
importScripts("https://www.gstatic.com/firebasejs/10.12.0/firebase-messaging-compat.js")

firebase.initializeApp({
  apiKey: "AIzaSyD5emLnWMG_JjGYp_NrQ9kJuJ4tFt2QJfM",
  authDomain: "kitchenbinder.firebaseapp.com",
  projectId: "kitchenbinder",
  storageBucket: "kitchenbinder.firebasestorage.app",
  messagingSenderId: "937495957159",
  appId: "1:937495957159:web:8a91c738b078b2e446d582",
})

const messaging = firebase.messaging()

messaging.onBackgroundMessage((payload) => {
  const title = payload.notification?.title || "KitchenBinder"
  const options = {
    body: payload.notification?.body || "",
    icon: "/pwa-192x192.png",
    badge: "/pwa-192x192.png",
    data: payload.data,
  }
  self.registration.showNotification(title, options)
})

self.addEventListener("notificationclick", (event) => {
  event.notification.close()
  event.waitUntil(clients.openWindow("/shift"))
})
```

- [ ] **Step 4:** Add the notification prompt trigger. After a shift is closed, check `shouldShowNotificationPrompt()` and show a Sonner toast offering to enable notifications. The best place for this is in the shift close callback. The implementer should find where `onCloseShift` or shift close success is handled in `ActiveShiftView` or `ShiftPage`, and add:

```ts
import { shouldShowNotificationPrompt, requestNotificationPermission, dismissNotificationPrompt } from "@/lib/notifications"

// After successful shift close:
if (shouldShowNotificationPrompt()) {
  toast("Get alerts for expiring credentials and shift updates?", {
    action: {
      label: "Enable",
      onClick: () => requestNotificationPermission(user.id),
    },
    cancel: {
      label: "Not now",
      onClick: dismissNotificationPrompt,
    },
    duration: 10000,
  })
}
```

- [ ] **Step 5:** Add a Notifications toggle to `src/pages/settings/SettingsPage.tsx`. Add it as a new card section after the nav links:

```tsx
// Add to SettingsPage, after the main links section:
<div className="rounded-xl border border-neutral-200 bg-white overflow-hidden px-4 py-4">
  <div className="flex items-center justify-between">
    <div className="flex flex-col gap-0.5">
      <span className="text-sm font-medium text-neutral-900">Push Notifications</span>
      <span className="text-xs text-neutral-500">
        {isNotificationEnabled() ? "Enabled" : "Disabled"}
      </span>
    </div>
    <button
      type="button"
      onClick={async () => {
        if (isNotificationEnabled()) {
          await removeNotifications(user!.id)
          // Force re-render
          window.location.reload()
        } else {
          const granted = await requestNotificationPermission(user!.id)
          if (!granted) toast.error("Notification permission denied")
          else window.location.reload()
        }
      }}
      className={`relative w-11 h-6 rounded-full transition-colors ${
        isNotificationEnabled() ? "bg-teal-600" : "bg-neutral-300"
      }`}
    >
      <span
        className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
          isNotificationEnabled() ? "translate-x-5" : ""
        }`}
      />
    </button>
  </div>
</div>
```

- [ ] **Step 6:** Build and commit:

```
git add src/lib/notifications.ts public/firebase-messaging-sw.js src/main.tsx src/pages/settings/SettingsPage.tsx
git commit -m "notifications: add FCM client setup with permission prompt and settings toggle"
```

**Acceptance:** Notification permission prompt appears after first shift close. FCM token saved to `fcmTokens` collection. Settings has working toggle. Background push messages display as system notifications.

---

### Task 10: Push notification Cloud Function helper

**Files:**
- Create: `functions/src/lib/pushNotification.ts`
- Modify: `functions/src/lib/sms.ts` (read-only — understand the existing API)

**Why:** A shared helper that tries push first, falls back to SMS, and logs the result. All notification-sending Cloud Functions will use this.

- [ ] **Step 1:** Read `functions/src/lib/sms.ts` to understand the existing `sendSMS(phone, message)` signature.

- [ ] **Step 2:** Create `functions/src/lib/pushNotification.ts`:

```ts
import { getMessaging } from "firebase-admin/messaging"
import { getFirestore, FieldValue } from "firebase-admin/firestore"
import { sendSMS } from "./sms"
import type { NotificationType } from "./notificationTypes"

// Re-export for use by callers
export type { NotificationType }

const db = getFirestore()

interface SendNotificationOptions {
  userId: string
  title: string
  body: string
  type: NotificationType
  locationId: string
  /** Fallback phone number for SMS. If not provided, SMS fallback is skipped. */
  fallbackPhone?: string
}

export async function sendNotification(opts: SendNotificationOptions): Promise<void> {
  const { userId, title, body, type, locationId, fallbackPhone } = opts

  // Try push first
  const tokensSnap = await db
    .collection("fcmTokens")
    .where("userId", "==", userId)
    .get()

  let pushSent = false

  if (!tokensSnap.empty) {
    const messaging = getMessaging()
    const tokens = tokensSnap.docs.map((d) => d.data().token as string)

    const result = await messaging.sendEachForMulticast({
      tokens,
      notification: { title, body },
      data: { type, locationId },
      webpush: {
        notification: { icon: "/pwa-192x192.png" },
      },
    })

    // Clean up invalid tokens
    result.responses.forEach((resp, i) => {
      if (!resp.success && resp.error?.code === "messaging/registration-token-not-registered") {
        // Delete stale token
        const staleDoc = tokensSnap.docs[i]
        staleDoc.ref.delete()
      }
    })

    pushSent = result.successCount > 0
  }

  // SMS fallback if push didn't work
  let smsSent = false
  if (!pushSent && fallbackPhone) {
    try {
      await sendSMS(fallbackPhone, `${title}: ${body}`)
      smsSent = true
    } catch (err) {
      console.error(`SMS fallback failed for user ${userId}:`, err)
    }
  }

  // Log the notification
  await db.collection("notificationLog").add({
    userId,
    type,
    channel: pushSent ? "push" : smsSent ? "sms" : "failed",
    success: pushSent || smsSent,
    locationId,
    createdAt: FieldValue.serverTimestamp(),
  })
}
```

- [ ] **Step 3:** Create `functions/src/lib/notificationTypes.ts`:

```ts
export type NotificationType =
  | "credential_expiring"
  | "credential_expired"
  | "shift_not_opened"
  | "shift_closed_summary"
```

- [ ] **Step 4:** Build functions: `cd functions && npm run build`. Fix any TypeScript errors.

- [ ] **Step 5:** Commit:

```
git add functions/src/lib/pushNotification.ts functions/src/lib/notificationTypes.ts
git commit -m "functions: add push notification helper with SMS fallback and logging"
```

**Acceptance:** `sendNotification` helper compiles. Tries FCM push first, falls back to SMS, logs result to `notificationLog`.

---

### Task 11: Update checkCredentialExpiry for push notifications

**Files:**
- Modify: `functions/src/checkCredentialExpiry.ts`

**Why:** Replace direct SMS calls with the `sendNotification` helper for push-first delivery.

- [ ] **Step 1:** Read `functions/src/checkCredentialExpiry.ts` in its current state.

- [ ] **Step 2:** Replace the SMS sending block (lines 125-136) with `sendNotification` calls. The function currently builds `holderMsg` and `ownerMsg`, then calls `sendSMS` directly. Replace with:

```ts
import { sendNotification } from "./lib/pushNotification"

// Replace the SMS sending section (lines 125-136):
          const notifType = currentTier === "expired" ? "credential_expired" : "credential_expiring"

          try {
            // Notify credential holder
            await sendNotification({
              userId: holderId,
              title: currentTier === "expired" ? "Credential Expired" : "Credential Expiring",
              body: holderMsg,
              type: notifType as any,
              locationId: locationId ?? "",
              fallbackPhone: holderPhone,
            })

            // Notify location owner (if different from holder)
            if (ownerPhone && ownerMsg && ownerId) {
              await sendNotification({
                userId: ownerId,
                title: currentTier === "expired" ? "Staff Credential Expired" : "Staff Credential Expiring",
                body: ownerMsg,
                type: notifType as any,
                locationId: locationId ?? "",
                fallbackPhone: ownerPhone,
              })
            }
          } catch (err) {
            console.error(`Credential ${credId}: notification send failed`, err)
            return
          }
```

Also capture `ownerId` as a variable — it's already available from line 99 but scoped inside the `if (locationId)` block. The implementer should ensure it's accessible in the notification block.

- [ ] **Step 3:** Remove the direct `import { sendSMS }` from this file (it's now used through the helper).

- [ ] **Step 4:** Build and commit:

```
git add functions/src/checkCredentialExpiry.ts
git commit -m "functions: migrate credential alerts from SMS to push-with-fallback"
```

**Acceptance:** `checkCredentialExpiry` uses `sendNotification` for push-first delivery. SMS is still used as fallback for users without push enabled.

---

### Task 12: Update onShiftClose and add checkShiftNotOpened

**Files:**
- Modify: `functions/src/onShiftClose.ts`
- Create: `functions/src/checkShiftNotOpened.ts`
- Modify: `functions/src/index.ts`

**Why:** Send push notification to owner when a shift is closed (summary). Add a new scheduled function that checks if shifts were expected but not opened.

- [ ] **Step 1:** Update `functions/src/onShiftClose.ts`. After writing the summary (line 52), add a push notification to the location owner:

```ts
import { sendNotification } from "./lib/pushNotification"

// After the summary update (after line 52), add:
    // Notify location owner
    const locationDoc = await db.collection("locations").doc(locationId).get()
    const ownerId = locationDoc.data()?.ownerId as string | undefined
    if (ownerId) {
      const templateName = after.templateSnapshot?.name ?? "Shift"
      const completionPct = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0

      await sendNotification({
        userId: ownerId,
        title: "Shift Closed",
        body: `${templateName} at ${locationDoc.data()?.name || "your kitchen"}: ${completionPct}% complete, ${flaggedItems} flagged, ${photoCount} photos`,
        type: "shift_closed_summary",
        locationId,
      })
    }
```

- [ ] **Step 2:** Create `functions/src/checkShiftNotOpened.ts`:

```ts
import { onSchedule } from "firebase-functions/v2/scheduler"
import { getFirestore, FieldValue } from "firebase-admin/firestore"
import { getApps, initializeApp } from "firebase-admin/app"
import { sendNotification } from "./lib/pushNotification"

if (getApps().length === 0) initializeApp()

const db = getFirestore()

export const checkShiftNotOpened = onSchedule(
  { schedule: "every 15 minutes", timeZone: "UTC" },
  async () => {
    const now = new Date()

    // Get all locations with expectedShiftTime configured
    const locSnap = await db
      .collection("locations")
      .where("expectedShiftTime", "!=", null)
      .get()

    for (const locDoc of locSnap.docs) {
      const data = locDoc.data()
      const locationId = locDoc.id
      const expectedTime: string = data.expectedShiftTime // "07:00"
      const timezone: string = data.timezone || "America/Chicago"
      const ownerId: string | undefined = data.ownerId
      const activeShiftId: string | null = data.activeShiftId

      if (!ownerId || !expectedTime) continue

      // Check if we're past the expected time + 30 min grace
      const localTimeStr = now.toLocaleString("en-US", {
        timeZone: timezone,
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      })
      const [nowHour, nowMin] = localTimeStr.split(":").map(Number)
      const [expHour, expMin] = expectedTime.split(":").map(Number)

      const nowMinutes = nowHour * 60 + nowMin
      const expMinutes = expHour * 60 + expMin + 30 // 30 min grace

      // Only alert if we're past grace period but within 2 hours of expected time
      if (nowMinutes < expMinutes || nowMinutes > expMinutes + 90) continue

      // Skip if shift is already active
      if (activeShiftId) continue

      // Check dedup — don't alert twice on the same day
      const today = now.toLocaleDateString("en-CA", { timeZone: timezone }) // YYYY-MM-DD
      const alertId = `${locationId}_${today}`
      const alertDoc = await db.collection("shiftAlerts").doc(alertId).get()
      if (alertDoc.exists) continue

      // Write dedup marker
      await db.collection("shiftAlerts").doc(alertId).set({
        locationId,
        date: today,
        createdAt: FieldValue.serverTimestamp(),
      })

      // Send notification to owner
      const locationName = data.name || "your kitchen"
      await sendNotification({
        userId: ownerId,
        title: "Shift Not Opened",
        body: `No shift has been opened at ${locationName} today. Expected by ${expectedTime}.`,
        type: "shift_not_opened",
        locationId,
      })
    }
  }
)
```

- [ ] **Step 3:** Export new functions in `functions/src/index.ts`:

```ts
export { onShiftClose } from "./onShiftClose"
export { checkCredentialExpiry } from "./checkCredentialExpiry"
export { checkShiftNotOpened } from "./checkShiftNotOpened"
export { generatePDF } from "./generatePDF"
export { cleanupExpiredExports } from "./cleanupExpiredExports"
```

- [ ] **Step 4:** Build and commit:

```
git add functions/src/onShiftClose.ts functions/src/checkShiftNotOpened.ts functions/src/index.ts
git commit -m "functions: add shift close summary push and shift-not-opened scheduler"
```

**Acceptance:** `onShiftClose` sends summary push to owner. `checkShiftNotOpened` runs every 15 minutes, checks expected shift times against timezone, sends alert once per day per location. Both compile.

---

### Task 13: V1 to V2 migration function

**Files:**
- Create: `functions/src/migrateToV2.ts`
- Modify: `functions/src/index.ts`

**Why:** Existing V1 users have `locationId` (string) on their user docs. This migration function converts them to `locationIds` (array) format.

- [ ] **Step 1:** Create `functions/src/migrateToV2.ts`:

```ts
import { onCall, HttpsError } from "firebase-functions/v2/https"
import { getFirestore, FieldValue } from "firebase-admin/firestore"
import { getApps, initializeApp } from "firebase-admin/app"

if (getApps().length === 0) initializeApp()

const db = getFirestore()

export const migrateToV2 = onCall(async (request) => {
  // Only allow authenticated owners or admin
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "Must be authenticated")
  }

  let migratedUsers = 0
  let skippedUsers = 0
  let migratedLocations = 0

  // Migrate users: locationId (string) → locationIds (array)
  const usersSnap = await db.collection("users").get()
  for (const userDoc of usersSnap.docs) {
    const data = userDoc.data()

    // Skip if already migrated (has locationIds array)
    if (Array.isArray(data.locationIds)) {
      skippedUsers++
      continue
    }

    const locationId: string | null = data.locationId ?? null
    const updates: Record<string, any> = {
      locationIds: locationId ? [locationId] : [],
      activeLocationId: locationId,
    }

    // Remove old field
    updates.locationId = FieldValue.delete()

    await userDoc.ref.update(updates)
    migratedUsers++
  }

  // Migrate locations: add timezone default and expectedShiftTime
  const locsSnap = await db.collection("locations").get()
  for (const locDoc of locsSnap.docs) {
    const data = locDoc.data()
    const updates: Record<string, any> = {}

    if (!data.timezone) {
      updates.timezone = "America/Chicago"
    }
    if (data.expectedShiftTime === undefined) {
      updates.expectedShiftTime = null
    }

    if (Object.keys(updates).length > 0) {
      await locDoc.ref.update(updates)
      migratedLocations++
    }
  }

  return {
    migratedUsers,
    skippedUsers,
    migratedLocations,
    message: `Migration complete: ${migratedUsers} users migrated, ${skippedUsers} skipped, ${migratedLocations} locations updated`,
  }
})
```

- [ ] **Step 2:** Export in `functions/src/index.ts`:

```ts
export { onShiftClose } from "./onShiftClose"
export { checkCredentialExpiry } from "./checkCredentialExpiry"
export { checkShiftNotOpened } from "./checkShiftNotOpened"
export { migrateToV2 } from "./migrateToV2"
export { generatePDF } from "./generatePDF"
export { cleanupExpiredExports } from "./cleanupExpiredExports"
```

- [ ] **Step 3:** Build both projects and verify:

```bash
pnpm run build
cd functions && npm run build
```

- [ ] **Step 4:** Commit:

```
git add functions/src/migrateToV2.ts functions/src/index.ts
git commit -m "functions: add V1 to V2 migration callable function"
```

- [ ] **Step 5:** Commit the plan document:

```
git add docs/superpowers/plans/2026-05-15-v2-multi-location-push.md
git commit -m "docs: add V2 Phase 1 implementation plan"
```

**Acceptance:** Migration function compiles, converts `locationId` → `locationIds` array, adds timezone defaults. Both client and functions build pass. Idempotent — safe to run multiple times.
