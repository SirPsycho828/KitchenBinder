# Phase 4: Compliance — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build credential tracking, override audit, Cloud Functions (SMS alerts, PDF export, shift summary), and PDF export client UI.

**Architecture:** Client-side credential management pages write directly to Firestore. Cloud Functions handle scheduled credential checks + Twilio SMS, server-side PDF generation with pdf-lib, export cleanup, and shift close summary computation. The client triggers PDF generation via `httpsCallable()`.

**Tech Stack:** React 19, Firestore, Firebase Cloud Functions v2 (Node 20), Twilio SMS, pdf-lib, Cloud Storage

---

### Task 1: Credential service enhancements

**Files:**
- Modify: `src/services/credentials.ts`
- Modify: `src/lib/photo.ts` (add credential photo helpers)

**Why:** Existing service has create/update/query but is missing delete, status computation, and expiry-reset on update. The credential form and page need these.

- [ ] **Step 1:** Add `computeCredentialStatus` helper

```ts
export function computeCredentialStatus(expiresAt: Date): CredentialStatus {
  const now = new Date()
  const diffMs = expiresAt.getTime() - now.getTime()
  const diffDays = diffMs / (1000 * 60 * 60 * 24)
  if (diffDays < 0) return "expired"
  if (diffDays <= 60) return "expiring_soon"
  return "valid"
}
```

- [ ] **Step 2:** Add `deleteCredential(credentialId)` — deletes the Firestore doc

- [ ] **Step 3:** Update `updateCredential` — when `expiresAt` changes, also reset `lastAlertSent: null` and recompute `status`

- [ ] **Step 4:** Update `createCredential` — compute status from expiresAt at creation time instead of hardcoding `"valid"`

- [ ] **Step 5:** Add credential photo helpers to `src/lib/photo.ts`:
  - `uploadCredentialPhoto(locationId, credentialId, blob): Promise<string>` — uploads to `locations/{locationId}/credentials/{credentialId}.jpg`, returns download URL
  - `deleteCredentialPhoto(locationId, credentialId): Promise<void>`
  - `getCredentialPhotoUrl(locationId, credentialId): Promise<string>`

- [ ] **Step 6:** Build, commit: `credential: enhance service with delete, status computation, and photo helpers`

**Acceptance:** Build passes, all functions exported and typed.

---

### Task 2: Credentials page

**Files:**
- Create: `src/pages/CredentialsPage.tsx`

**Why:** The main credentials tab accessible from bottom nav. Owner sees all staff grouped by person, staff sees only own credentials.

- [ ] **Step 1:** Read existing files: `types/index.ts`, `services/credentials.ts`, `services/users.ts`, `hooks/useAuth.ts`, `components/ui/badge.tsx`

- [ ] **Step 2:** Create `CredentialsPage.tsx`:
  - Uses `useAuth()` to get `user`, `locationId`
  - Owner: query `getCredentialsForLocation(locationId)` + staff list from `getUsersForLocation(locationId)` (need to add this), group credentials by userId, sort groups so staff with expired creds appear first
  - Staff: query `getCredentialsForUser(userId)`, show only own
  - Each credential row shows: type label (or customLabel for "other"), expiration date formatted, status badge (green/amber/red)
  - Within each person group, sort by status: expired → expiring_soon → valid
  - "+ Add credential" button per person (owner) or single "Add Credential" (staff)
  - Tap a credential row → opens edit form (Task 3)
  - Empty state per person: "No credentials yet"

- [ ] **Step 3:** Add `getUsersForLocation(locationId)` to `src/services/users.ts` — query users where `locationId == locationId`

- [ ] **Step 4:** Credential type display labels map:

```ts
const CREDENTIAL_LABELS: Record<CredentialType, string> = {
  food_handler: "Food Handler Card",
  servsafe: "ServSafe Certificate",
  business_license: "Business License",
  health_permit: "Health Permit",
  other: "Other",
}
```

- [ ] **Step 5:** Status badge colors:
  - `valid` → green-50 bg, green-700 text
  - `expiring_soon` → amber-50 bg, amber-700 text
  - `expired` → red-50 bg, red-700 text

Client-side also re-checks `expiresAt < now` for real-time accuracy beyond the daily cron.

- [ ] **Step 6:** Build, commit: `credential: add credentials page with owner and staff views`

**Acceptance:** Page shows grouped credentials with status badges.

---

### Task 3: Credential form dialog

**Files:**
- Create: `src/components/CredentialFormDialog.tsx`

**Why:** Add/edit/delete credentials. Bottom sheet form with type select, dates, certificate photo.

- [ ] **Step 1:** Create `CredentialFormDialog.tsx`:
  - Props: `open`, `onClose`, `locationId`, `targetUserId`, `existingCredential?` (for edit mode)
  - Fields: Type (select dropdown), Custom label (shown only for "other"), Issued date (optional), Expiration date (required), Certificate photo (optional)
  - Type options: Food Handler Card, ServSafe Certificate, Business License, Health Permit, Other
  - Date inputs use `<input type="date">`
  - Photo: camera icon button using existing photo compression from `lib/photo.ts`, shows thumbnail if photo exists
  - On save (new): call `createCredential()` with computed status
  - On save (edit): call `updateCredential()` — if expiresAt changed, also reset `lastAlertSent` and recompute status
  - Delete button (bottom of form, only in edit mode): confirmation dialog, calls `deleteCredential()` + `deleteCredentialPhoto()`

- [ ] **Step 2:** Validation:
  - Type required
  - Custom label required when type is "other", max 80 chars
  - Issued date must be in the past (if provided)
  - Expiration date required (past dates allowed for recording already-expired credentials)

- [ ] **Step 3:** Wire into CredentialsPage — "+ Add credential" opens dialog with targetUserId, tapping existing credential opens dialog in edit mode with pre-filled data

- [ ] **Step 4:** Build, commit: `credential: add credential form dialog with add, edit, and delete`

**Acceptance:** Can create, edit, and delete credentials. Photo upload works.

---

### Task 4: Override flow in shift open

**Files:**
- Modify: `src/pages/shift/OpenShiftFlow.tsx`
- Create: `src/components/OverrideDialog.tsx`

**Why:** The current OpenShiftFlow has a basic expired credential warning but no override form. Need the full override dialog with reason selection for owners.

- [ ] **Step 1:** Create `OverrideDialog.tsx`:
  - Props: `open`, `onClose`, `credential` (the expired one), `locationId`, `userId`, `onOverrideComplete`
  - Shows: credential type label, expiration date, "X days ago"
  - Reason radio group: Renewal in progress, Appointment scheduled, Waiting for replacement, Emergency staffing, Other
  - Optional detail textarea (max 200 chars)
  - Warning text: "This override is permanent and will appear in exported binders."
  - Cancel and Confirm Override buttons
  - On confirm: call `createOverride()` with computed `daysExpired`, then call `onOverrideComplete`

- [ ] **Step 2:** Update `OpenShiftFlow.tsx`:
  - When owner has expired credentials: instead of just a warning card, show a blocking dialog listing each expired credential
  - "Update Credential" button → navigate to `/credentials`
  - "Override and Start Shift" button → opens OverrideDialog for the first expired credential
  - After override is confirmed, continue to shift open
  - Store the created override's shiftId after shift is opened (update the override doc with the new shiftId — add `updateOverrideShiftId` to overrides service)

- [ ] **Step 3:** Add `updateOverrideShiftId(overrideId, shiftId)` to `src/services/overrides.ts`

- [ ] **Step 4:** Build, commit: `shift: add full override dialog with reason selection for expired credentials`

**Acceptance:** Owner can override expired credential with reason, override record created, shift opens.

---

### Task 5: Audit log page

**Files:**
- Create: `src/pages/settings/AuditLogPage.tsx`

**Why:** Owners view all credential overrides for their location.

- [ ] **Step 1:** Create `AuditLogPage.tsx`:
  - Back button to `/settings`
  - Query `getOverridesForLocation(locationId)` — sorted by createdAt DESC
  - Each row shows: date/time, staff member name (look up from users), credential type, days expired, reason label, detail (or "--")
  - Need to look up user display names — use `getUsersForLocation` or build a userId→name map
  - Empty state: "No credential overrides yet"
  - Credential type labels use same map as CredentialsPage

- [ ] **Step 2:** Override reason display labels:

```ts
const REASON_LABELS: Record<string, string> = {
  renewal_in_progress: "Renewal in progress",
  appointment_scheduled: "Appointment scheduled",
  waiting_replacement: "Waiting for replacement",
  emergency_staffing: "Emergency staffing",
  other: "Other",
}
```

- [ ] **Step 3:** Build, commit: `settings: add override audit log page`

**Acceptance:** Audit log page shows overrides with all metadata.

---

### Task 6: Cloud Functions setup + onShiftClose

**Files:**
- Create: `functions/package.json`
- Create: `functions/tsconfig.json`
- Create: `functions/src/index.ts`
- Create: `functions/src/onShiftClose.ts`
- Modify: `firebase.json` (if it exists, or create)

**Why:** Initialize the Cloud Functions project. Start with `onShiftClose` since it's the simplest triggered function and validates the setup.

- [ ] **Step 1:** Create `functions/package.json`:
  - Dependencies: `firebase-admin`, `firebase-functions`
  - Engine: Node 20
  - Build script: `tsc`

- [ ] **Step 2:** Create `functions/tsconfig.json`:
  - Target: ES2020, module: commonjs, outDir: lib, strict

- [ ] **Step 3:** Create `functions/src/index.ts` — export all functions

- [ ] **Step 4:** Create `functions/src/onShiftClose.ts`:
  - `onDocumentUpdated` trigger on `locations/{locationId}/shifts/{shiftId}`
  - Check if status changed from "open" to "closed"
  - Read all logEntries for the shift
  - Compute summary: totalItems, completedItems, flaggedItems, photoCount
  - Write summary back to shift doc

- [ ] **Step 5:** Create or update `firebase.json` to include functions config

- [ ] **Step 6:** Run `cd functions && npm install && npm run build` to verify

- [ ] **Step 7:** Commit: `functions: initialize Cloud Functions with onShiftClose trigger`

**Acceptance:** Functions build passes.

---

### Task 7: checkCredentialExpiry + Twilio SMS

**Files:**
- Create: `functions/src/checkCredentialExpiry.ts`
- Create: `functions/src/lib/sms.ts`

**Why:** Daily cron that evaluates credentials and sends SMS alerts via Twilio.

- [ ] **Step 1:** Add `twilio` to functions/package.json dependencies

- [ ] **Step 2:** Create `functions/src/lib/sms.ts`:
  - Initialize Twilio client from environment config (`TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER`)
  - `sendSMS(to: string, body: string): Promise<void>` — wraps `client.messages.create()`

- [ ] **Step 3:** Create `functions/src/checkCredentialExpiry.ts`:
  - Scheduled: `onSchedule({ schedule: "every day 08:00", timeZone: "America/Los_Angeles" })`
  - Query all credentials where `expiresAt` is within 60 days from now or past
  - Process in batches of 50
  - For each: compute tier, skip if `lastAlertSent === currentTier`, compose messages from templates, send SMS to holder + owner (if different), update `lastAlertSent` and `status`
  - Message templates per PRD 13 (warning vs expired, holder vs owner variants)

- [ ] **Step 4:** Build functions, commit: `functions: add credential expiry check with Twilio SMS alerts`

**Acceptance:** Functions build passes.

---

### Task 8: generatePDF callable

**Files:**
- Create: `functions/src/generatePDF.ts`
- Create: `functions/src/lib/pdfBuilder.ts`

**Why:** Server-side PDF generation callable from client.

- [ ] **Step 1:** Add `pdf-lib` to functions/package.json dependencies

- [ ] **Step 2:** Create `functions/src/lib/pdfBuilder.ts`:
  - Helper class that wraps pdf-lib for the KitchenBinder PDF layout
  - US Letter, 0.75in margins, Helvetica font
  - Methods: `addCoverPage(locationData, dateRange, stats)`, `addCredentialSummary(credentials)`, `addOverrideAudit(overrides)`, `addShiftDetail(shift, entries, photos)`, `addHeader(locationName, pageNum)`, `addFooter(date, pageNum, totalPages)`
  - Photo embedding: fetch from Cloud Storage, resize to 300px wide, embed as JPEG 70%

- [ ] **Step 3:** Create `functions/src/generatePDF.ts`:
  - `onCall` with auth check (owner for all, staff for own single-shift only)
  - Input validation: mode, locationId, shiftId or startDate/endDate
  - Date range max 90 days
  - Query shifts, logEntries, credentials, overrides for scope
  - Fetch photos in parallel batches of 20
  - Build PDF using pdfBuilder
  - Upload to `locations/{locationId}/exports/{timestamp}.pdf`
  - Return signed download URL (1 hour expiry)

- [ ] **Step 4:** Build functions, commit: `functions: add PDF generation callable with pdf-lib`

**Acceptance:** Functions build passes.

---

### Task 9: cleanupExpiredExports

**Files:**
- Create: `functions/src/cleanupExpiredExports.ts`

**Why:** Daily cleanup of PDF exports older than 7 days.

- [ ] **Step 1:** Create `functions/src/cleanupExpiredExports.ts`:
  - Scheduled: `onSchedule({ schedule: "every day 02:00", timeZone: "UTC" })`
  - List files under `locations/` matching `*/exports/*`
  - Delete files with `timeCreated` older than 7 days
  - Log count of deleted files

- [ ] **Step 2:** Export from `functions/src/index.ts`

- [ ] **Step 3:** Build functions, commit: `functions: add daily cleanup for expired PDF exports`

**Acceptance:** Functions build passes.

---

### Task 10: PDF export client UI

**Files:**
- Modify: `src/pages/shift/ShiftDetailPage.tsx` (add Export PDF button)
- Create: `src/components/ExportBinderDialog.tsx`
- Modify: `src/pages/settings/SettingsPage.tsx` (add Export Binder link for owners)
- Create: `src/lib/exportPDF.ts` (callable wrapper)

**Why:** Client-side UI for triggering PDF generation and downloading.

- [ ] **Step 1:** Create `src/lib/exportPDF.ts`:
  - Import `getFunctions, httpsCallable` from `firebase/functions`
  - `requestSingleShiftPDF(locationId, shiftId): Promise<{ url: string }>` — calls `generatePDF` callable
  - `requestDateRangePDF(locationId, startDate, endDate): Promise<{ url: string }>` — calls `generatePDF` callable

- [ ] **Step 2:** Add "Export PDF" button to `ShiftDetailPage.tsx`:
  - Below the summary stats bar
  - Loading state: "Building your report..."
  - Success: show Download button (opens URL) + Share Link button (copies to clipboard)
  - Error states per PRD

- [ ] **Step 3:** Create `ExportBinderDialog.tsx`:
  - Date range picker: start date, end date (default last 30 days, max 90 days)
  - "Generate" button → loading state → success with download/share
  - Validation: range must be ≤ 90 days, end ≥ start

- [ ] **Step 4:** Add "Export Binder" to Settings page (owner only)

- [ ] **Step 5:** Build, commit: `export: add PDF export UI for single shift and date-range binder`

**Acceptance:** Export buttons render, callable wrapper typed, build passes.

---

### Task 11: Router wiring and final verification

**Files:**
- Modify: `src/router/index.tsx`
- Modify: `src/pages/settings/SettingsPage.tsx`

**Why:** Wire all new pages into the router and ensure everything builds.

- [ ] **Step 1:** Add routes:
  - `/credentials` → CredentialsPage (replaces placeholder)
  - `/settings/audit-log` → AuditLogPage (owner only)

- [ ] **Step 2:** Add "Audit Log" link to SettingsPage (owner only)

- [ ] **Step 3:** Full build verification: `pnpm run build` for client, `cd functions && npm run build` for functions

- [ ] **Step 4:** Commit: `router: wire credentials and audit log routes`

- [ ] **Step 5:** Verify full commit history is clean

**Acceptance:** All routes resolve, both client and functions build pass, clean commit history.
