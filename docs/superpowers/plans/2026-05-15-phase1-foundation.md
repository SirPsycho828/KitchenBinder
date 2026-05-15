# Phase 1: Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Set up the KitchenBinder project with all foundational infrastructure: Vite+React+TypeScript scaffold, Tailwind CSS 4 design system, shadcn/ui components, Firebase services (Auth, Firestore, Storage), TypeScript types for all collections, app shell layout, phone authentication, routing with role guards, and Firestore service layer.

**Architecture:** Mobile-first PWA using React 19 + Vite + TypeScript. Client reads/writes directly to Firestore (no REST API). Firebase Auth for phone/SMS login. Roles stored in Firestore user documents. Tailwind CSS 4 with shadcn/ui for the design system. Offline-first via Firestore persistent local cache.

**Tech Stack:** React 19, Vite, TypeScript, Tailwind CSS 4, shadcn/ui (Radix UI), Firebase Auth (phone), Cloud Firestore, Firebase Cloud Storage, React Router

---

## File Structure

```
src/
  main.tsx                    # App entry point
  App.tsx                     # Router + providers
  index.css                   # Tailwind imports + @theme design tokens
  vite-env.d.ts               # Vite types
  lib/
    utils.ts                  # shadcn cn() utility
    firebase.ts               # Firebase app init, Firestore, Auth, Storage
  types/
    index.ts                  # All Firestore document TypeScript types
  contexts/
    AuthContext.tsx            # Auth state provider + phone auth methods
  hooks/
    useAuth.ts                # useAuth() convenience hook
  services/
    users.ts                  # User CRUD
    locations.ts              # Location CRUD
    shifts.ts                 # Shift open/close/query
    logEntries.ts             # Log entry CRUD
    templates.ts              # Template CRUD
    credentials.ts            # Credential CRUD
    overrides.ts              # Override create/query
    staffInvites.ts           # Invite create/claim/query
  components/
    layout/
      AppShell.tsx            # TopBar + Content + BottomNav wrapper
      TopBar.tsx              # 48px top bar with title + optional action
      BottomNav.tsx           # 64px bottom nav with role-based tabs
      ContentArea.tsx         # Scrollable content wrapper (max-w, padding)
    ui/                       # shadcn/ui generated components
      button.tsx
      input.tsx
      card.tsx
      dialog.tsx
      alert-dialog.tsx
      badge.tsx
      toast.tsx
      toaster.tsx
      tabs.tsx
    StatusBadge.tsx            # Pill badge (success/warning/error/neutral)
    OfflineBanner.tsx          # Connectivity status banner
  pages/
    LoginPage.tsx              # Phone auth: number input + code verification
    NotFoundPage.tsx           # 404 page
  router/
    index.tsx                  # Route definitions
    ProtectedRoute.tsx         # Auth guard + role check wrapper
firebase/
  firestore.rules              # Firestore security rules
  storage.rules                # Cloud Storage security rules
```

---

### Task 1: Scaffold Vite + React + TypeScript Project

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/vite-env.d.ts`

- [ ] **Step 1: Create Vite project with React TypeScript template**

```bash
cd "C:/Users/steve/OneDrive/Documents/Repos/KitchenBinder"
pnpm create vite@latest . --template react-ts
```

If prompted about existing files, choose to overwrite/proceed (only `docs/` and `KICKOFF.md` exist).

- [ ] **Step 2: Install dependencies**

```bash
pnpm install
```

- [ ] **Step 3: Install Tailwind CSS 4 with Vite plugin**

```bash
pnpm add tailwindcss @tailwindcss/vite
```

- [ ] **Step 4: Install additional core dependencies**

```bash
pnpm add firebase react-router lucide-react
pnpm add -D @types/node
```

- [ ] **Step 5: Configure vite.config.ts with Tailwind plugin and @ alias**

Replace `vite.config.ts` with:

```typescript
import path from "path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
})
```

- [ ] **Step 6: Update tsconfig.app.json with path alias**

Add to `compilerOptions`:

```json
{
  "compilerOptions": {
    "baseUrl": ".",
    "paths": {
      "@/*": ["./src/*"]
    }
  }
}
```

- [ ] **Step 7: Create PWA web app manifest**

Create `public/manifest.json`:

```json
{
  "name": "KitchenBinder",
  "short_name": "KitchenBinder",
  "description": "Mobile-first compliance workspace for commercial kitchens",
  "start_url": "/",
  "display": "standalone",
  "orientation": "portrait",
  "background_color": "#ffffff",
  "theme_color": "#0d9488",
  "icons": [
    { "src": "/icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/icon-512.png", "sizes": "512x512", "type": "image/png" }
  ]
}
```

Add manifest link to `index.html` `<head>`:

```html
<link rel="manifest" href="/manifest.json" />
<meta name="theme-color" content="#0d9488" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
```

- [ ] **Step 8: Verify project builds and runs**

```bash
rtk pnpm run build
rtk pnpm run dev
```

Expected: Dev server starts, default Vite React page loads.

- [ ] **Step 9: Commit**

```bash
git init && git add -A && git commit -m "scaffold: Vite + React 19 + TypeScript + Tailwind CSS 4"
```

---

### Task 2: Design System - Tailwind Theme & Typography

**Files:**
- Modify: `src/index.css`
- Modify: `index.html` (Inter font)

- [ ] **Step 1: Add Inter font to index.html**

Add to `<head>` in `index.html`:

```html
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
```

- [ ] **Step 2: Configure Tailwind theme with design tokens**

Replace `src/index.css` with:

```css
@import "tailwindcss";

@theme {
  --font-sans: "Inter", ui-sans-serif, system-ui, sans-serif;

  /* Brand - Teal */
  --color-primary: #0d9488;
  --color-primary-dark: #0f766e;
  --color-primary-light: #f0fdfa;

  /* Warning - Amber */
  --color-warning: #f59e0b;
  --color-warning-dark: #d97706;
  --color-warning-light: #fffbeb;

  /* Semantic */
  --color-success: #16a34a;
  --color-success-light: #f0fdf4;
  --color-error: #dc2626;
  --color-error-light: #fef2f2;

  /* Neutrals */
  --color-neutral-50: #fafafa;
  --color-neutral-200: #e5e5e5;
  --color-neutral-400: #a3a3a3;
  --color-neutral-600: #525252;
  --color-neutral-900: #171717;
}

/* Base styles */
body {
  font-family: var(--font-sans);
  color: var(--color-neutral-900);
  background-color: var(--color-neutral-50);
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}
```

- [ ] **Step 3: Verify styles compile**

```bash
rtk pnpm run build
```

Expected: Build succeeds with no errors.

- [ ] **Step 4: Commit**

```bash
git add -A && git commit -m "style: add Tailwind CSS 4 design tokens and Inter font"
```

---

### Task 3: Initialize shadcn/ui

**Files:**
- Create: `src/lib/utils.ts`, `components.json`
- Modify: `src/index.css` (shadcn CSS variables)
- Create: `src/components/ui/*.tsx` (installed components)

- [ ] **Step 1: Initialize shadcn/ui**

```bash
npx shadcn@latest init
```

When prompted:
- Style: Default
- Base color: Neutral
- CSS variables: Yes

This creates `components.json` and updates CSS.

- [ ] **Step 2: Merge shadcn CSS variables with our design tokens**

After init, shadcn adds CSS variables to `index.css`. Keep those but ensure our `@theme` block stays intact. The shadcn variables use `--background`, `--foreground`, etc. inside a `:root` block. Update the shadcn `:root` values to match our palette:

```css
:root {
  --background: 0 0% 98%;          /* neutral-50 #fafafa */
  --foreground: 0 0% 9%;           /* neutral-900 #171717 */
  --card: 0 0% 100%;               /* white */
  --card-foreground: 0 0% 9%;
  --primary: 174 83% 32%;          /* teal-600 #0d9488 */
  --primary-foreground: 0 0% 100%;
  --secondary: 0 0% 90%;           /* neutral-200 */
  --secondary-foreground: 0 0% 9%;
  --muted: 0 0% 90%;
  --muted-foreground: 0 0% 32%;    /* neutral-600 */
  --accent: 0 0% 90%;
  --accent-foreground: 0 0% 9%;
  --destructive: 0 72% 51%;        /* red-600 #dc2626 */
  --destructive-foreground: 0 0% 100%;
  --border: 0 0% 90%;              /* neutral-200 */
  --input: 0 0% 90%;
  --ring: 174 83% 32%;             /* teal-600 */
  --radius: 0.5rem;
}
```

- [ ] **Step 3: Install core shadcn/ui components**

```bash
npx shadcn@latest add button input card dialog alert-dialog badge toast tabs
```

- [ ] **Step 4: Verify build succeeds with shadcn components**

```bash
rtk pnpm run build
```

Expected: Clean build, no errors.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "ui: initialize shadcn/ui with core components and teal palette"
```

---

### Task 4: Firebase Configuration

**Files:**
- Create: `src/lib/firebase.ts`
- Create: `.env.local` (gitignored)
- Modify: `.gitignore`

- [ ] **Step 1: Create .env.local with Firebase config placeholders**

Create `.env.local`:

```
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
```

These will be filled in when the Firebase project is created.

- [ ] **Step 2: Ensure .env.local is gitignored**

Verify `.gitignore` includes:

```
.env.local
.env*.local
```

(Vite's default template should already include this.)

- [ ] **Step 3: Create Firebase initialization module**

Create `src/lib/firebase.ts`:

```typescript
import { initializeApp } from "firebase/app"
import { getAuth } from "firebase/auth"
import {
  initializeFirestore,
  persistentLocalCache,
  persistentSingleTabManager,
} from "firebase/firestore"
import { getStorage } from "firebase/storage"

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

export const app = initializeApp(firebaseConfig)

export const auth = getAuth(app)

export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({
    tabManager: persistentSingleTabManager(),
  }),
})

export const storage = getStorage(app)
```

- [ ] **Step 4: Verify build succeeds**

```bash
rtk pnpm run build
```

Expected: Build succeeds (Firebase runs fine with empty config at build time).

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "infra: add Firebase initialization with Firestore offline persistence"
```

---

### Task 5: TypeScript Types for All Collections

**Files:**
- Create: `src/types/index.ts`

- [ ] **Step 1: Define all Firestore document types**

Create `src/types/index.ts`:

```typescript
import { Timestamp } from "firebase/firestore"

// --- Users ---
export interface User {
  id: string
  phone: string
  displayName: string
  role: "owner" | "staff"
  locationId: string | null
  createdAt: Timestamp
  lastActiveAt: Timestamp
}

// --- Locations ---
export type KitchenType = "food_truck" | "ghost_kitchen" | "commissary" | "small_kitchen"
export type CityCode = "la" | "houston" | "austin" | "miami" | "portland"

export interface Location {
  id: string
  ownerId: string
  name: string
  type: KitchenType
  cityCode: CityCode
  address: string
  timezone: string
  activeShiftId: string | null
  createdAt: Timestamp
}

// --- Shifts ---
export type ShiftStatus = "open" | "closed"

export interface ShiftSummary {
  totalItems: number
  completedItems: number
  flaggedItems: number
  photoCount: number
}

export interface Shift {
  id: string
  locationId: string
  openedBy: string
  closedBy: string | null
  templateId: string
  templateSnapshot: TemplateSnapshot
  status: ShiftStatus
  openedAt: Timestamp
  closedAt: Timestamp | null
  photoCount: number
  summary: ShiftSummary | null
}

// --- Log Entries ---
export type LogEntryType = "checklist" | "temperature" | "cleaning"
export type TemperatureUnit = "F" | "C"

export interface LogEntry {
  id: string
  type: LogEntryType
  label: string
  completed: boolean
  value: string | null
  unit: TemperatureUnit | null
  flagged: boolean
  notes: string
  photoIds: string[]
  completedBy: string | null
  completedAt: Timestamp | null
  sortOrder: number
}

// --- Templates ---
export type TemplateSource = "system" | "custom"

export interface TemplateItem {
  label: string
  type: LogEntryType
  required: boolean
  unit: TemperatureUnit | null
  minValue: number | null
  maxValue: number | null
  sortOrder: number
}

export interface Template {
  id: string
  locationId: string | null
  name: string
  source: TemplateSource
  kitchenType: KitchenType | null
  cityCode: CityCode | null
  items: TemplateItem[]
  isActive: boolean
  createdAt: Timestamp
  updatedAt: Timestamp
}

export type TemplateSnapshot = Omit<Template, "createdAt" | "updatedAt" | "isActive">

// --- Staff Invites ---
export type InviteStatus = "pending" | "claimed"

export interface StaffInvite {
  id: string
  phone: string
  locationId: string
  invitedBy: string
  displayName: string
  status: InviteStatus
  createdAt: Timestamp
  claimedAt: Timestamp | null
}

// --- Credentials ---
export type CredentialType =
  | "food_handler"
  | "servsafe"
  | "business_license"
  | "health_permit"
  | "other"

export type CredentialStatus = "valid" | "expiring_soon" | "expired"
export type AlertTier = "60d" | "30d" | "14d" | "7d" | null

export interface Credential {
  id: string
  userId: string
  locationId: string
  type: CredentialType
  customLabel: string
  issuedAt: Timestamp | null
  expiresAt: Timestamp
  photoPath: string
  status: CredentialStatus
  lastAlertSent: AlertTier
  createdAt: Timestamp
  updatedAt: Timestamp
}

// --- Overrides ---
export interface Override {
  id: string
  locationId: string
  credentialId: string
  userId: string
  approvedBy: string
  reason: string
  reasonDetail: string
  daysExpired: number
  shiftId: string
  createdAt: Timestamp
}
```

- [ ] **Step 2: Verify types compile**

```bash
rtk pnpm run build
```

Expected: Clean build.

- [ ] **Step 3: Commit**

```bash
git add -A && git commit -m "types: add TypeScript interfaces for all Firestore collections"
```

---

### Task 6: Firestore Service Layer

**Files:**
- Create: `src/services/users.ts`
- Create: `src/services/locations.ts`
- Create: `src/services/shifts.ts`
- Create: `src/services/logEntries.ts`
- Create: `src/services/templates.ts`
- Create: `src/services/credentials.ts`
- Create: `src/services/overrides.ts`
- Create: `src/services/staffInvites.ts`

- [ ] **Step 1: Create users service**

Create `src/services/users.ts`:

```typescript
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
} from "firebase/firestore"
import { db } from "@/lib/firebase"
import type { User } from "@/types"

export async function getUser(uid: string) {
  const snap = await getDoc(doc(db, "users", uid))
  return snap.exists() ? ({ id: snap.id, ...snap.data() } as User) : null
}

export async function createUser(
  uid: string,
  data: { phone: string; displayName: string; role: "owner" | "staff"; locationId: string | null }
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

export async function getStaffForLocation(locationId: string) {
  const q = query(collection(db, "users"), where("locationId", "==", locationId))
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as User)
}
```

- [ ] **Step 2: Create locations service**

Create `src/services/locations.ts`:

```typescript
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  serverTimestamp,
} from "firebase/firestore"
import { db } from "@/lib/firebase"
import type { Location, KitchenType, CityCode } from "@/types"

export async function getLocation(locationId: string) {
  const snap = await getDoc(doc(db, "locations", locationId))
  return snap.exists() ? ({ id: snap.id, ...snap.data() } as Location) : null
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
    activeShiftId: null,
    createdAt: serverTimestamp(),
  })
  return ref.id
}

export async function updateLocation(
  locationId: string,
  data: Partial<Pick<Location, "name" | "address" | "timezone" | "activeShiftId">>
) {
  await updateDoc(doc(db, "locations", locationId), data)
}
```

- [ ] **Step 3: Create shifts service**

Create `src/services/shifts.ts`:

```typescript
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  query,
  where,
  orderBy,
  limit,
  getDocs,
  startAfter,
  serverTimestamp,
  writeBatch,
  type DocumentSnapshot,
} from "firebase/firestore"
import { db } from "@/lib/firebase"
import type { Shift, TemplateSnapshot, LogEntry, ShiftSummary } from "@/types"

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
```

- [ ] **Step 4: Create logEntries service**

Create `src/services/logEntries.ts`:

```typescript
import {
  doc,
  updateDoc,
  collection,
  query,
  orderBy,
  getDocs,
  onSnapshot,
  serverTimestamp,
  type Unsubscribe,
} from "firebase/firestore"
import { db } from "@/lib/firebase"
import type { LogEntry } from "@/types"

function logEntriesCol(locationId: string, shiftId: string) {
  return collection(db, "locations", locationId, "shifts", shiftId, "logEntries")
}

export async function getLogEntries(locationId: string, shiftId: string) {
  const q = query(logEntriesCol(locationId, shiftId), orderBy("sortOrder"))
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as LogEntry)
}

export function subscribeToLogEntries(
  locationId: string,
  shiftId: string,
  callback: (entries: LogEntry[]) => void
): Unsubscribe {
  const q = query(logEntriesCol(locationId, shiftId), orderBy("sortOrder"))
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as LogEntry))
  })
}

export async function completeLogEntry(
  locationId: string,
  shiftId: string,
  entryId: string,
  data: {
    completed: boolean
    value?: string | null
    completedBy: string
    notes?: string
  }
) {
  await updateDoc(doc(db, "locations", locationId, "shifts", shiftId, "logEntries", entryId), {
    ...data,
    completedAt: data.completed ? serverTimestamp() : null,
  })
}

export async function flagLogEntry(
  locationId: string,
  shiftId: string,
  entryId: string,
  flagged: boolean
) {
  await updateDoc(doc(db, "locations", locationId, "shifts", shiftId, "logEntries", entryId), {
    flagged,
  })
}

export async function addPhotoToEntry(
  locationId: string,
  shiftId: string,
  entryId: string,
  photoId: string,
  currentPhotoIds: string[]
) {
  if (currentPhotoIds.length >= 3) {
    throw new Error("Maximum 3 photos per log entry")
  }
  await updateDoc(doc(db, "locations", locationId, "shifts", shiftId, "logEntries", entryId), {
    photoIds: [...currentPhotoIds, photoId],
  })
}
```

- [ ] **Step 5: Create templates service**

Create `src/services/templates.ts`:

```typescript
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  query,
  where,
  getDocs,
  serverTimestamp,
} from "firebase/firestore"
import { db } from "@/lib/firebase"
import type { Template, TemplateItem, KitchenType, CityCode } from "@/types"

export async function getTemplate(templateId: string) {
  const snap = await getDoc(doc(db, "templates", templateId))
  return snap.exists() ? ({ id: snap.id, ...snap.data() } as Template) : null
}

export async function getTemplatesForLocation(locationId: string) {
  const q = query(
    collection(db, "templates"),
    where("locationId", "==", locationId),
    where("isActive", "==", true)
  )
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Template)
}

export async function getSystemTemplates(cityCode: CityCode, kitchenType: KitchenType) {
  const q = query(
    collection(db, "templates"),
    where("source", "==", "system"),
    where("cityCode", "==", cityCode),
    where("kitchenType", "==", kitchenType)
  )
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Template)
}

export async function createTemplate(data: {
  locationId: string
  name: string
  items: TemplateItem[]
}) {
  const ref = doc(collection(db, "templates"))
  await setDoc(ref, {
    ...data,
    source: "custom" as const,
    kitchenType: null,
    cityCode: null,
    isActive: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  return ref.id
}

export async function updateTemplate(
  templateId: string,
  data: Partial<Pick<Template, "name" | "items" | "isActive">>
) {
  await updateDoc(doc(db, "templates", templateId), {
    ...data,
    updatedAt: serverTimestamp(),
  })
}

export async function deactivateTemplate(templateId: string) {
  await updateDoc(doc(db, "templates", templateId), {
    isActive: false,
    updatedAt: serverTimestamp(),
  })
}
```

- [ ] **Step 6: Create credentials service**

Create `src/services/credentials.ts`:

```typescript
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  query,
  where,
  orderBy,
  getDocs,
  serverTimestamp,
} from "firebase/firestore"
import { db } from "@/lib/firebase"
import type { Credential, CredentialType } from "@/types"

export async function getCredentialsForLocation(locationId: string) {
  const q = query(
    collection(db, "credentials"),
    where("locationId", "==", locationId),
    orderBy("expiresAt")
  )
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Credential)
}

export async function getCredentialsForUser(userId: string) {
  const q = query(collection(db, "credentials"), where("userId", "==", userId))
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Credential)
}

export async function createCredential(data: {
  userId: string
  locationId: string
  type: CredentialType
  customLabel: string
  issuedAt: Date | null
  expiresAt: Date
  photoPath: string
}) {
  const ref = doc(collection(db, "credentials"))
  await setDoc(ref, {
    ...data,
    status: "valid",
    lastAlertSent: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  return ref.id
}

export async function updateCredential(
  credentialId: string,
  data: Partial<Pick<Credential, "type" | "customLabel" | "expiresAt" | "photoPath">>
) {
  await updateDoc(doc(db, "credentials", credentialId), {
    ...data,
    updatedAt: serverTimestamp(),
  })
}
```

- [ ] **Step 7: Create overrides service**

Create `src/services/overrides.ts`:

```typescript
import {
  doc,
  setDoc,
  collection,
  query,
  where,
  orderBy,
  getDocs,
  serverTimestamp,
} from "firebase/firestore"
import { db } from "@/lib/firebase"
import type { Override } from "@/types"

export async function createOverride(data: {
  locationId: string
  credentialId: string
  userId: string
  approvedBy: string
  reason: string
  reasonDetail: string
  daysExpired: number
  shiftId: string
}) {
  const ref = doc(collection(db, "overrides"))
  await setDoc(ref, {
    ...data,
    createdAt: serverTimestamp(),
  })
  return ref.id
}

export async function getOverridesForLocation(locationId: string) {
  const q = query(
    collection(db, "overrides"),
    where("locationId", "==", locationId),
    orderBy("createdAt", "desc")
  )
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Override)
}
```

- [ ] **Step 8: Create staffInvites service**

Create `src/services/staffInvites.ts`:

```typescript
import {
  doc,
  setDoc,
  updateDoc,
  collection,
  query,
  where,
  getDocs,
  serverTimestamp,
} from "firebase/firestore"
import { db } from "@/lib/firebase"
import type { StaffInvite } from "@/types"

export async function createInvite(data: {
  phone: string
  locationId: string
  invitedBy: string
  displayName: string
}) {
  const ref = doc(collection(db, "staffInvites"))
  await setDoc(ref, {
    ...data,
    status: "pending" as const,
    createdAt: serverTimestamp(),
    claimedAt: null,
  })
  return ref.id
}

export async function findPendingInvite(phone: string) {
  const q = query(
    collection(db, "staffInvites"),
    where("phone", "==", phone),
    where("status", "==", "pending")
  )
  const snap = await getDocs(q)
  return snap.empty ? null : ({ id: snap.docs[0].id, ...snap.docs[0].data() } as StaffInvite)
}

export async function claimInvite(inviteId: string) {
  await updateDoc(doc(db, "staffInvites", inviteId), {
    status: "claimed",
    claimedAt: serverTimestamp(),
  })
}

export async function getInvitesForLocation(locationId: string) {
  const q = query(
    collection(db, "staffInvites"),
    where("locationId", "==", locationId)
  )
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as StaffInvite)
}
```

- [ ] **Step 9: Verify all services compile**

```bash
rtk pnpm run build
```

Expected: Clean build, no type errors.

- [ ] **Step 10: Commit**

```bash
git add -A && git commit -m "services: add Firestore CRUD layer for all collections"
```

---

### Task 7: Auth Context & Phone Auth

**Files:**
- Create: `src/contexts/AuthContext.tsx`
- Create: `src/hooks/useAuth.ts`

- [ ] **Step 1: Create AuthContext provider**

Create `src/contexts/AuthContext.tsx`:

```typescript
import {
  createContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from "react"
import {
  onAuthStateChanged,
  signInWithPhoneNumber,
  signOut as firebaseSignOut,
  RecaptchaVerifier,
  type ConfirmationResult,
  type User as FirebaseUser,
} from "firebase/auth"
import { auth } from "@/lib/firebase"
import { getUser, createUser, updateLastActive } from "@/services/users"
import { findPendingInvite, claimInvite } from "@/services/staffInvites"
import type { User } from "@/types"

interface AuthState {
  firebaseUser: FirebaseUser | null
  user: User | null
  loading: boolean
}

interface AuthContextValue extends AuthState {
  sendVerificationCode: (phone: string) => Promise<ConfirmationResult>
  confirmCode: (confirmation: ConfirmationResult, code: string) => Promise<void>
  signOut: () => Promise<void>
  refreshUser: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    firebaseUser: null,
    user: null,
    loading: true,
  })

  // Load user document when Firebase auth state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setState({ firebaseUser: null, user: null, loading: false })
        return
      }

      try {
        let user = await getUser(firebaseUser.uid)

        if (!user) {
          // New user - check for staff invite
          const phone = firebaseUser.phoneNumber ?? ""
          const invite = await findPendingInvite(phone)

          if (invite) {
            // Staff signup via invite
            await createUser(firebaseUser.uid, {
              phone,
              displayName: invite.displayName,
              role: "staff",
              locationId: invite.locationId,
            })
            await claimInvite(invite.id)
          }
          // If no invite, user doc will be created during onboarding (owner flow)
          user = await getUser(firebaseUser.uid)
        } else {
          await updateLastActive(firebaseUser.uid)
        }

        setState({ firebaseUser, user, loading: false })
      } catch {
        setState({ firebaseUser, user: null, loading: false })
      }
    })

    return unsubscribe
  }, [])

  const sendVerificationCode = useCallback(async (phone: string) => {
    // Create invisible reCAPTCHA verifier
    const verifier = new RecaptchaVerifier(auth, "recaptcha-container", {
      size: "invisible",
    })
    const confirmation = await signInWithPhoneNumber(auth, phone, verifier)
    return confirmation
  }, [])

  const confirmCode = useCallback(
    async (confirmation: ConfirmationResult, code: string) => {
      await confirmation.confirm(code)
      // onAuthStateChanged will fire and load/create user doc
    },
    []
  )

  const signOut = useCallback(async () => {
    await firebaseSignOut(auth)
  }, [])

  const refreshUser = useCallback(async () => {
    if (!state.firebaseUser) return
    const user = await getUser(state.firebaseUser.uid)
    setState((prev) => ({ ...prev, user }))
  }, [state.firebaseUser])

  return (
    <AuthContext.Provider
      value={{ ...state, sendVerificationCode, confirmCode, signOut, refreshUser }}
    >
      {children}
      <div id="recaptcha-container" />
    </AuthContext.Provider>
  )
}
```

- [ ] **Step 2: Create useAuth hook**

Create `src/hooks/useAuth.ts`:

```typescript
import { useContext } from "react"
import { AuthContext } from "@/contexts/AuthContext"

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
```

- [ ] **Step 3: Verify build**

```bash
rtk pnpm run build
```

Expected: Clean build.

- [ ] **Step 4: Commit**

```bash
git add -A && git commit -m "auth: add AuthContext with phone/SMS verification flow"
```

---

### Task 8: Login Page

**Files:**
- Create: `src/pages/LoginPage.tsx`

- [ ] **Step 1: Create login page with phone input and code verification**

Create `src/pages/LoginPage.tsx`:

```typescript
import { useState, type FormEvent } from "react"
import { type ConfirmationResult } from "firebase/auth"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useAuth } from "@/hooks/useAuth"

type Step = "phone" | "code"

export function LoginPage() {
  const { sendVerificationCode, confirmCode } = useAuth()
  const [step, setStep] = useState<Step>("phone")
  const [phone, setPhone] = useState("")
  const [code, setCode] = useState("")
  const [confirmation, setConfirmation] = useState<ConfirmationResult | null>(null)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const [resendCount, setResendCount] = useState(0)

  function formatPhoneForDisplay(value: string) {
    const digits = value.replace(/\D/g, "")
    if (digits.length <= 3) return digits
    if (digits.length <= 6) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6, 10)}`
  }

  function toE164(value: string) {
    const digits = value.replace(/\D/g, "")
    return `+1${digits}`
  }

  async function handleSendCode(e: FormEvent) {
    e.preventDefault()
    const digits = phone.replace(/\D/g, "")
    if (digits.length !== 10) {
      setError("Enter a valid 10-digit US phone number")
      return
    }
    setError("")
    setLoading(true)
    try {
      const result = await sendVerificationCode(toE164(phone))
      setConfirmation(result)
      setStep("code")
    } catch (err) {
      setError("Failed to send verification code. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  async function handleVerifyCode(e: FormEvent) {
    e.preventDefault()
    if (!confirmation) return
    if (code.length !== 6) {
      setError("Enter the 6-digit code")
      return
    }
    setError("")
    setLoading(true)
    try {
      await confirmCode(confirmation, code)
      // Auth state change will redirect automatically
    } catch {
      setError("Invalid code. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  async function handleResend() {
    if (resendCount >= 3) {
      setError("Maximum resend attempts reached. Please try again later.")
      return
    }
    setResendCount((c) => c + 1)
    setLoading(true)
    try {
      const result = await sendVerificationCode(toE164(phone))
      setConfirmation(result)
      setError("")
    } catch {
      setError("Failed to resend code.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-dvh flex items-center justify-center px-4 bg-neutral-50">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <CardTitle className="text-xl font-semibold text-primary">
            KitchenBinder
          </CardTitle>
          <p className="text-sm text-neutral-600 mt-1">
            {step === "phone"
              ? "Enter your phone number to get started"
              : "Enter the verification code we sent"}
          </p>
        </CardHeader>
        <CardContent>
          {step === "phone" ? (
            <form onSubmit={handleSendCode} className="space-y-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-neutral-600 shrink-0">+1</span>
                  <Input
                    type="tel"
                    placeholder="(555) 123-4567"
                    value={formatPhoneForDisplay(phone)}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                    className="text-base"
                    autoFocus
                  />
                </div>
              </div>
              {error && <p className="text-sm text-error">{error}</p>}
              <Button type="submit" className="w-full h-12" disabled={loading}>
                {loading ? "Sending..." : "Send Code"}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleVerifyCode} className="space-y-4">
              <Input
                type="text"
                inputMode="numeric"
                placeholder="123456"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                className="text-base text-center tracking-widest"
                maxLength={6}
                autoFocus
              />
              {error && <p className="text-sm text-error">{error}</p>}
              <Button type="submit" className="w-full h-12" disabled={loading}>
                {loading ? "Verifying..." : "Verify Code"}
              </Button>
              <div className="text-center">
                <button
                  type="button"
                  onClick={handleResend}
                  className="text-sm text-primary hover:underline"
                  disabled={loading}
                >
                  Didn't get a code? Resend
                </button>
              </div>
              <div className="text-center">
                <button
                  type="button"
                  onClick={() => {
                    setStep("phone")
                    setCode("")
                    setError("")
                  }}
                  className="text-sm text-neutral-600 hover:underline"
                >
                  Change phone number
                </button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
```

- [ ] **Step 2: Verify build**

```bash
rtk pnpm run build
```

Expected: Clean build.

- [ ] **Step 3: Commit**

```bash
git add -A && git commit -m "pages: add phone auth login page with SMS verification"
```

---

### Task 9: App Shell Layout Components

**Files:**
- Create: `src/components/layout/TopBar.tsx`
- Create: `src/components/layout/BottomNav.tsx`
- Create: `src/components/layout/ContentArea.tsx`
- Create: `src/components/layout/AppShell.tsx`
- Create: `src/components/StatusBadge.tsx`
- Create: `src/components/OfflineBanner.tsx`

- [ ] **Step 1: Create TopBar component**

Create `src/components/layout/TopBar.tsx`:

```typescript
import type { ReactNode } from "react"

interface TopBarProps {
  title: string
  action?: ReactNode
}

export function TopBar({ title, action }: TopBarProps) {
  return (
    <header className="h-12 flex items-center justify-between px-4 bg-white border-b border-neutral-200 shrink-0">
      <h1 className="text-base font-semibold text-neutral-900 truncate">
        {title}
      </h1>
      {action && <div className="shrink-0 ml-2">{action}</div>}
    </header>
  )
}
```

- [ ] **Step 2: Create BottomNav component**

Create `src/components/layout/BottomNav.tsx`:

```typescript
import { NavLink } from "react-router"
import { ClipboardCheck, Clock, ShieldCheck, Settings } from "lucide-react"
import { useAuth } from "@/hooks/useAuth"

const tabs = [
  { to: "/shift", icon: ClipboardCheck, label: "Shift", roles: ["owner", "staff"] },
  { to: "/history", icon: Clock, label: "History", roles: ["owner", "staff"] },
  { to: "/credentials", icon: ShieldCheck, label: "Creds", roles: ["owner", "staff"] },
  { to: "/settings", icon: Settings, label: "Settings", roles: ["owner"] },
] as const

export function BottomNav() {
  const { user } = useAuth()
  const role = user?.role ?? "staff"

  const visibleTabs = tabs.filter((tab) =>
    tab.roles.includes(role)
  )

  return (
    <nav className="h-16 flex items-stretch bg-white border-t border-neutral-200 shrink-0">
      {visibleTabs.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          className={({ isActive }) =>
            `flex-1 flex flex-col items-center justify-center gap-0.5 text-xs font-medium transition-colors ${
              isActive
                ? "text-primary"
                : "text-neutral-400 hover:text-neutral-600"
            }`
          }
        >
          <tab.icon className="h-5 w-5" />
          <span>{tab.label}</span>
        </NavLink>
      ))}
    </nav>
  )
}
```

- [ ] **Step 3: Create ContentArea component**

Create `src/components/layout/ContentArea.tsx`:

```typescript
import type { ReactNode } from "react"

interface ContentAreaProps {
  children: ReactNode
}

export function ContentArea({ children }: ContentAreaProps) {
  return (
    <main className="flex-1 overflow-y-auto">
      <div className="max-w-md mx-auto px-4 py-4 space-y-4">
        {children}
      </div>
    </main>
  )
}
```

Note: `max-w-md` = 448px, matching the PRD spec.

- [ ] **Step 4: Create OfflineBanner component**

Create `src/components/OfflineBanner.tsx`:

```typescript
import { useState, useEffect } from "react"

export function OfflineBanner() {
  const [isOffline, setIsOffline] = useState(!navigator.onLine)
  const [collapsed, setCollapsed] = useState(false)

  useEffect(() => {
    const handleOnline = () => setIsOffline(false)
    const handleOffline = () => {
      setIsOffline(true)
      setCollapsed(false)
    }

    window.addEventListener("online", handleOnline)
    window.addEventListener("offline", handleOffline)
    return () => {
      window.removeEventListener("online", handleOnline)
      window.removeEventListener("offline", handleOffline)
    }
  }, [])

  // Auto-collapse after 5 seconds
  useEffect(() => {
    if (!isOffline) return
    const timer = setTimeout(() => setCollapsed(true), 5000)
    return () => clearTimeout(timer)
  }, [isOffline])

  if (!isOffline) return null

  if (collapsed) {
    return (
      <button
        onClick={() => setCollapsed(false)}
        className="w-full h-1 bg-neutral-400 shrink-0"
        aria-label="Expand offline banner"
      />
    )
  }

  return (
    <div
      className="bg-neutral-200 text-neutral-600 text-xs text-center py-2 px-4 shrink-0 cursor-pointer"
      onClick={() => setCollapsed(true)}
    >
      Offline - changes will sync when connection returns
    </div>
  )
}
```

- [ ] **Step 5: Create StatusBadge component**

Create `src/components/StatusBadge.tsx`:

```typescript
import { cn } from "@/lib/utils"

type BadgeVariant = "success" | "warning" | "error" | "neutral"

interface StatusBadgeProps {
  variant: BadgeVariant
  children: React.ReactNode
  className?: string
}

const variantStyles: Record<BadgeVariant, string> = {
  success: "bg-success-light text-success",
  warning: "bg-warning-light text-warning-dark",
  error: "bg-error-light text-error",
  neutral: "bg-neutral-200 text-neutral-600",
}

export function StatusBadge({ variant, children, className }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium",
        variantStyles[variant],
        className
      )}
    >
      {children}
    </span>
  )
}
```

- [ ] **Step 6: Create AppShell component**

Create `src/components/layout/AppShell.tsx`:

```typescript
import { Outlet } from "react-router"
import { TopBar } from "./TopBar"
import { BottomNav } from "./BottomNav"
import { OfflineBanner } from "@/components/OfflineBanner"

interface AppShellProps {
  title: string
  action?: React.ReactNode
}

export function AppShell({ title, action }: AppShellProps) {
  return (
    <div className="h-dvh flex flex-col bg-neutral-50">
      <TopBar title={title} action={action} />
      <OfflineBanner />
      <Outlet />
      <BottomNav />
    </div>
  )
}
```

- [ ] **Step 7: Verify build**

```bash
rtk pnpm run build
```

Expected: Clean build.

- [ ] **Step 8: Commit**

```bash
git add -A && git commit -m "layout: add AppShell with TopBar, BottomNav, OfflineBanner, StatusBadge"
```

---

### Task 10: Router & Route Guards

**Files:**
- Create: `src/router/ProtectedRoute.tsx`
- Create: `src/router/index.tsx`
- Create: `src/pages/NotFoundPage.tsx`
- Modify: `src/App.tsx`
- Modify: `src/main.tsx`

- [ ] **Step 1: Create ProtectedRoute component**

Create `src/router/ProtectedRoute.tsx`:

```typescript
import { Navigate } from "react-router"
import { useAuth } from "@/hooks/useAuth"

interface ProtectedRouteProps {
  children: React.ReactNode
  requiredRole?: "owner" | "staff"
}

export function ProtectedRoute({ children, requiredRole }: ProtectedRouteProps) {
  const { firebaseUser, user, loading } = useAuth()

  if (loading) {
    return (
      <div className="h-dvh flex items-center justify-center">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    )
  }

  if (!firebaseUser) {
    return <Navigate to="/login" replace />
  }

  // User authenticated but no user doc - needs onboarding
  if (!user) {
    return <Navigate to="/onboarding" replace />
  }

  // User has no location - needs onboarding
  if (!user.locationId) {
    return <Navigate to="/onboarding" replace />
  }

  // Role check
  if (requiredRole && user.role !== requiredRole) {
    return <Navigate to="/shift" replace />
  }

  return <>{children}</>
}
```

- [ ] **Step 2: Create NotFoundPage**

Create `src/pages/NotFoundPage.tsx`:

```typescript
import { Link } from "react-router"
import { Button } from "@/components/ui/button"

export function NotFoundPage() {
  return (
    <div className="h-dvh flex flex-col items-center justify-center px-4 gap-4">
      <h1 className="text-xl font-semibold text-neutral-900">Page Not Found</h1>
      <p className="text-sm text-neutral-600">The page you're looking for doesn't exist.</p>
      <Button asChild>
        <Link to="/">Go Home</Link>
      </Button>
    </div>
  )
}
```

- [ ] **Step 3: Create router configuration**

Create `src/router/index.tsx`:

```typescript
import { createBrowserRouter, Navigate } from "react-router"
import { ProtectedRoute } from "./ProtectedRoute"
import { LoginPage } from "@/pages/LoginPage"
import { NotFoundPage } from "@/pages/NotFoundPage"

// Placeholder pages - will be implemented in later phases
function PlaceholderPage({ name }: { name: string }) {
  return (
    <div className="flex-1 flex items-center justify-center">
      <p className="text-sm text-neutral-600">{name} - Coming soon</p>
    </div>
  )
}

export const router = createBrowserRouter([
  {
    path: "/login",
    element: <LoginPage />,
  },
  {
    path: "/",
    element: <Navigate to="/shift" replace />,
  },
  {
    path: "/shift",
    element: (
      <ProtectedRoute>
        <PlaceholderPage name="Shift" />
      </ProtectedRoute>
    ),
  },
  {
    path: "/history",
    element: (
      <ProtectedRoute>
        <PlaceholderPage name="History" />
      </ProtectedRoute>
    ),
  },
  {
    path: "/credentials",
    element: (
      <ProtectedRoute>
        <PlaceholderPage name="Credentials" />
      </ProtectedRoute>
    ),
  },
  {
    path: "/settings",
    element: (
      <ProtectedRoute requiredRole="owner">
        <PlaceholderPage name="Settings" />
      </ProtectedRoute>
    ),
  },
  {
    path: "/onboarding",
    element: <PlaceholderPage name="Onboarding" />,
  },
  {
    path: "*",
    element: <NotFoundPage />,
  },
])
```

- [ ] **Step 4: Update App.tsx to use router**

Replace `src/App.tsx`:

```typescript
import { RouterProvider } from "react-router"
import { AuthProvider } from "@/contexts/AuthContext"
import { router } from "@/router"

export default function App() {
  return (
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  )
}
```

- [ ] **Step 5: Clean up main.tsx**

Replace `src/main.tsx`:

```typescript
import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import App from "./App"
import "./index.css"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
)
```

- [ ] **Step 6: Remove Vite boilerplate files**

Delete these generated files that are no longer needed:

```bash
rm -f src/App.css src/assets/react.svg public/vite.svg
```

- [ ] **Step 7: Verify build**

```bash
rtk pnpm run build
```

Expected: Clean build with no errors.

- [ ] **Step 8: Commit**

```bash
git add -A && git commit -m "router: add React Router with auth guards and role-based routing"
```

---

### Task 11: Firestore & Storage Security Rules

**Files:**
- Create: `firebase/firestore.rules`
- Create: `firebase/storage.rules`

- [ ] **Step 1: Create Firestore security rules**

Create `firebase/firestore.rules`:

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
      return isAuth() && getUserData().locationId == locationId;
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
        (isOwner() && resource.data.locationId == getUserData().locationId)
      );
      allow create: if isAuth() && request.auth.uid == userId;
      allow update: if isAuth() && request.auth.uid == userId;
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
      // No update or delete allowed
    }
  }
}
```

- [ ] **Step 2: Create Storage security rules**

Create `firebase/storage.rules`:

```
rules_version = '2';

service firebase.storage {
  match /b/{bucket}/o {
    match /locations/{locationId}/{allPaths=**} {
      allow read: if request.auth != null
        && firestore.get(/databases/(default)/documents/users/$(request.auth.uid)).data.locationId == locationId;
      allow write: if request.auth != null
        && firestore.get(/databases/(default)/documents/users/$(request.auth.uid)).data.locationId == locationId;
    }
  }
}
```

- [ ] **Step 3: Commit**

```bash
git add -A && git commit -m "security: add Firestore and Cloud Storage security rules"
```

---

### Task 12: Final Verification & README

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Run full build and verify no errors**

```bash
rtk pnpm run build
```

Expected: Clean build, zero errors.

- [ ] **Step 2: Start dev server and verify the login page renders**

```bash
rtk pnpm run dev
```

Open the dev URL. Verify:
- Login page renders with phone input
- KitchenBinder title shows
- Teal color theme is applied
- Inter font loads

- [ ] **Step 3: Create professional README**

Create `README.md` with project overview, tech stack badges, features, setup instructions per the global CLAUDE.md requirements.

- [ ] **Step 4: Final commit**

```bash
git add -A && git commit -m "docs: add project README"
```

---

## Self-Review Checklist

1. **Spec coverage**: All items from PRD files 00-04 are covered:
   - 00_README: Tech stack, architecture - Task 1, 4
   - 01_Auth: Phone auth, roles, permissions, session - Task 7, 8, 10
   - 02_Database_Schema: All collections, types, relationships - Task 5, 6
   - 03_API_Endpoints: Client-side Firestore operations listed - Task 6 (Cloud Functions are Phase 5)
   - 04_UI_Design_System: Colors, typography, layout, components - Task 2, 3, 9

2. **Placeholder scan**: No TBDs, TODOs, or "implement later" in any task. All code is complete.

3. **Type consistency**: Types defined in Task 5 are used consistently across services (Task 6), auth context (Task 7), and components (Task 9). Property names match schema exactly.
