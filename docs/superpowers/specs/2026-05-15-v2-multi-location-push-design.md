# V2 Phase 1: Multi-Location Support & Push Notifications — Design Spec

## Overview

Enable owners to manage multiple kitchen locations from a single account, with a location switcher and cross-location dashboard. Add push notifications (with SMS fallback) for credential alerts, shift reminders, and shift close summaries.

**Scope boundaries:**
- Owner multi-location only. Staff floating between locations is future work.
- Push preferred with SMS fallback. Full SMS removal is a future phase.

---

## 1. Data Model Changes

### User document (`users/{userId}`)

```
// V1 (remove)
locationId: string | null

// V2 (add)
locationIds: string[]              // all locations user belongs to (max 20)
activeLocationId: string | null    // last-selected location, persists across sessions
role: "owner" | "staff"            // unchanged — role is global, not per-location
```

Max 20 locations per user (owners). Staff users have exactly 1 entry in `locationIds` for V2 (staff floating is future work). Enforced in security rules and client validation. If scale demands grow beyond 20, migrate to bridge collection pattern at that point.

### Location document (`locations/{locationId}`)

```
// Add to existing fields
expectedShiftTime: string | null   // "07:00" (24h format), for shift-not-opened alerts
timezone: string                    // "America/Chicago" (IANA), required for scheduling
```

### FCM tokens (new collection `fcmTokens/{tokenId}`)

```
userId: string
token: string                      // FCM registration token
createdAt: Timestamp
updatedAt: Timestamp
```

Flat root collection keyed by token hash. Simple to query by userId, easy to clean up stale tokens.

### Migration from V1

Cloud Function `migrateToV2`:
1. Query all user docs where `locationId` exists as string field
2. For each user: set `locationIds: [locationId]`, set `activeLocationId: locationId`, delete `locationId`
3. For each location missing `timezone`: set `timezone: "America/Chicago"` (safe default)
4. Set `expectedShiftTime: null` on all locations (opt-in)
5. Idempotent — skip users that already have `locationIds` array

---

## 2. Security Rules Changes

### Core helper rewrite

```
// V2
function isLinkedToLocation(locationId) {
  return isAuth() && locationId in getUserData().locationIds;
}
```

`in` operator checks array membership in Firestore rules.

### Rules that change

- `locations/{locationId}` — read/update: `isLinkedToLocation(locationId)` (same call, new implementation)
- `locations/{locationId}/shifts/**` — same pattern, no rule signature changes
- `templates` — read where `locationId` matches: unchanged (query-side filter)
- `credentials` — read by `locationId`: unchanged
- `users/{userId}` — update: add validation that `locationIds` array length <= 20

All downstream rules (shifts, log entries, overrides, staff invites) already pass `locationId` through `isLinkedToLocation`. The helper swap propagates automatically.

### New rule for fcmTokens

```
match /fcmTokens/{tokenId} {
  allow create, update: if isAuth() && request.resource.data.userId == request.auth.uid;
  allow read, delete: if isAuth() && resource.data.userId == request.auth.uid;
}
```

---

## 3. Location Context & Switcher

### LocationContext (`src/contexts/LocationContext.tsx`)

- Reads `user.locationIds` and `user.activeLocationId` from AuthContext
- Fetches all location documents in parallel on mount
- Exposes: `activeLocation`, `locations` (all), `switchLocation(locationId)`
- `switchLocation` updates `user.activeLocationId` in Firestore and local state
- If `activeLocationId` is null or stale (removed from array), defaults to first in `locationIds`

### LocationSwitcher (`src/components/layout/LocationSwitcher.tsx`)

- Top bar dropdown: active location name + chevron in app header
- Dropdown lists all locations with kitchen type badge
- Selecting a new location calls `switchLocation()`
- Single location: hides dropdown entirely (no visual change from V1)

### SwitchLocationDialog (`src/components/layout/SwitchLocationDialog.tsx`)

- Triggers when switching AND (active shift exists OR pending photo uploads > 0)
- Warning text: "You have an active shift at **{locationName}** with **{n}** pending photo uploads. The shift will stay open. Switch to **{targetName}**?"
- Two buttons: "Cancel" / "Switch Anyway"
- No active shift and no pending uploads: switches silently, no dialog

### Page refactoring

Every page currently reading `user.locationId` changes to `activeLocation.id` from `useLocation()` hook. Mechanical find-and-replace across ~15 page/component files. No logic changes — just the source of the locationId value.

---

## 4. Add Location Flow

**Entry point:** Settings page > "Add Location" button (visible to owners only).

**Flow** (reuses existing components):

1. **Location form** — same fields as onboarding step 2: name, address, kitchen type, city. Reuse/extract existing `LocationForm` component.
2. **Template picker** — same as onboarding step 3: system templates filtered by kitchen type + city. Reuse existing `TemplateSelector` component.
3. **Submit** — batch write: create location doc, copy selected templates with new `locationId`, append new location ID to `user.locationIds`, set `activeLocationId` to new location.
4. **Redirect** — switch to new location context, land on dashboard.

**Staff:** Starts empty. Owner invites from Staff Management page after switching to new location. No invite flow changes needed — invites already carry `locationId`.

**Limits:** Max 20 locations per owner (security rules + client check before showing "Add Location").

---

## 5. Cross-Location Dashboard

Activates when `locationIds.length > 1`. Single-location owners see existing V1 dashboard unchanged.

### Aggregate summary row (top)

- Total active shifts / total locations (e.g., "2 of 3 kitchens active")
- Total expiring credentials across all locations
- Total flagged items from recent shifts

### Location status cards (below summary)

Each card shows:
- Location name + kitchen type badge
- Active shift indicator (green dot) or "No active shift" (gray)
- Badge counts: credential alerts (red), flagged items (amber)
- Last shift closed time (relative: "2 hours ago")
- Tap card → switch to that location, enter single-location dashboard

### Priority ordering

Cards sorted by urgency: locations with credential alerts first, then active shifts, then idle.

### Data loading

Parallel fetch per location: active shift (1 query), credential alerts (1 query), last closed shift (1 query). 3 reads per location — 15 reads for 5 locations. Acceptable for Firestore pricing.

---

## 6. Push Notifications

### FCM Setup

- Add `firebase-messaging` to client dependencies
- Request permission after first successful shift close (natural engagement moment)
- On grant: get FCM token, write to `fcmTokens` collection
- Service worker handles `push` event via `firebase-messaging-sw.js` (merged into existing PWA service worker via `importScripts`)

### Notification types

| Type | Trigger | Recipients | Priority |
|------|---------|------------|----------|
| Credential expiring | Scheduled daily 8am location time | Staff member + location owner | High |
| Credential expired | Scheduled daily 8am location time | Staff member + location owner | High |
| Shift not opened | Scheduled at `expectedShiftTime` + 30min grace | Location owner only | Normal |
| Shift closed summary | `onShiftClose` trigger | Location owner only | Normal |

**Shift closed summary content:** Location name, template name, completion percentage (items completed / total), flagged item count, photo count.

### Delivery logic (per notification)

1. Query `fcmTokens` for recipient's userId
2. If tokens exist → send push via FCM Admin SDK
3. If no tokens (permission never granted) → fall back to SMS via Twilio
4. If push fails (token expired/invalid) → delete stale token, fall back to SMS
5. Log delivery method to `notificationLog/{autoId}` collection for debugging (fields: `userId`, `type`, `channel` ("push"|"sms"), `success`, `locationId`, `createdAt`)

### Cloud Functions (new + modified)

- **New:** `sendPushNotification` — shared helper, push-then-SMS-fallback logic
- **New:** `checkShiftNotOpened` — scheduled every 15 minutes, checks each location's `expectedShiftTime` against timezone, sends alert if no active shift and alert not already sent today (tracked via `shiftAlerts/{locationId}_{YYYY-MM-DD}` doc to prevent duplicates)
- **Modified:** `checkCredentialExpiry` — add push-before-SMS using shared helper
- **Modified:** `onShiftClose` — add shift summary push to owner

### Permission UX

- First prompt: after first shift close, toast: "Get alerts for expiring credentials and shift updates?" with "Enable" / "Not now"
- "Enable" → browser permission dialog
- "Not now" → don't ask again for 7 days (timestamp in localStorage)
- Settings page: "Notifications" toggle to revoke/re-enable anytime

---

## 7. Migration Strategy

### Deployment order

1. Deploy transitional security rules that accept BOTH `locationId` (string) and `locationIds` (array)
2. Run `migrateToV2` Cloud Function
3. Deploy final security rules (only check `locationIds`)
4. Deploy V2 client

### Client safety

V2 client only reads `locationIds` / `activeLocationId`. If user hits V2 client pre-migration, `locationIds` is undefined — AuthContext treats as "needs onboarding" (same as null locationId today).

### Rollback

If migration fails partway, users with old `locationId` string still work under transitional rules. No data loss — migration only adds fields, removes old field as final step.
