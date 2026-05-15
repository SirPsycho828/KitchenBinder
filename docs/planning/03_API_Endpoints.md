## Overview

KitchenBinder is primarily a client-side app that reads and writes directly to Firestore using the Firebase SDK. Cloud Functions handle operations that require server-side execution: PDF generation, scheduled credential checks, SMS dispatch, and account deletion cleanup. There is no REST API layer between the client and Firestore -- security rules (defined in `01_Auth.md`) enforce authorization at the database level.

Cloud Functions fall into three categories: callable functions (invoked by the client), scheduled functions (cron-triggered), and triggered functions (fired by Firestore document changes).


## Dependencies

- `01_Auth.md` -- Auth context and role verification in callable functions
- `02_Database_Schema.md` -- All collections referenced by functions
- `11_Photo_Capture.md` -- Photo compression and storage paths
- `13_SMS_Notifications.md` -- Alert logic and SMS provider details
- `14_PDF_Export.md` -- PDF layout and content specifications


## Client-Side Firestore Operations

These are NOT Cloud Functions. They are direct Firestore SDK calls from the React app. Listed here for completeness since they form the core data access layer.

### Reads

| Operation | Collection Path | Query Pattern |
|-----------|----------------|---------------|
| Load current user | `users/{uid}` | Direct doc read |
| Load location | `locations/{locationId}` | Direct doc read |
| Check for active shift | `locations/{locationId}` | Read `activeShiftId` field |
| Load shift + log entries | `shifts/{shiftId}` then `logEntries` subcollection | Doc read + subcollection ordered by `sortOrder` |
| Shift history | `shifts` subcollection | `locationId` + `openedAt` DESC, paginated (20 per page) |
| Staff list | `users` | Where `locationId` == current location |
| Check pending invite | `staffInvites` | Where `phone` == auth phone AND `status` == `pending` |
| Load templates | `templates` | Where `locationId` == current OR `source` == `system`, filtered by `isActive` |
| System templates for onboarding | `templates` | Where `source` == `system` AND `cityCode` matches AND `kitchenType` matches |
| Credentials for location | `credentials` | Where `locationId` == current, ordered by `expiresAt` |
| My credentials | `credentials` | Where `userId` == current user |
| Override audit log | `overrides` | Where `locationId` == current, ordered by `createdAt` DESC |

### Writes

| Operation | Details |
|-----------|---------|
| Create user document | On first auth, write to `users/{uid}` |
| Create location | During onboarding, write to `locations` |
| Open shift | Create `shifts` doc, create `logEntries` from template snapshot, set `activeShiftId` on location |
| Close shift | Update shift `status`, `closedAt`, `closedBy`, compute `summary`, clear `activeShiftId` |
| Complete log entry | Update individual `logEntries` doc with value, completedBy, completedAt |
| Create/update template | Write to `templates` collection |
| Create staff invite | Write to `staffInvites` |
| Claim invite | Update invite `status` to `claimed`, create user doc with `staff` role |
| Add/update credential | Write to `credentials` collection |
| Create override | Write to `overrides` collection (immutable after creation) |

Shift open and close involve multiple writes and should use Firestore batched writes to ensure atomicity.


## Callable Cloud Functions

Invoked by the client via `httpsCallable()`. All require authenticated user context.

### `generatePDF`

Generates an inspector-ready PDF binder. See `14_PDF_Export.md` for layout specs.

**Auth**: Owner role, or Staff role for own single-shift exports only.

**Input**:
| Param | Type | Notes |
|-------|------|-------|
| locationId | string | Required |
| mode | string | `single_shift` or `date_range` |
| shiftId | string | Required if mode is `single_shift` |
| startDate | string | ISO 8601. Required if mode is `date_range`. |
| endDate | string | ISO 8601. Required if mode is `date_range`. |

**Process**:
1. Validate auth and role permissions
2. Query shifts and log entries for the specified scope
3. Fetch associated photos from Cloud Storage (include as embedded images, compressed to thumbnail size for PDF)
4. Query credentials and overrides within the date range
5. Render PDF server-side (library TBD -- likely `pdf-lib` or `puppeteer` with an HTML template)
6. Upload generated PDF to Cloud Storage at `locations/{locationId}/exports/{timestamp}.pdf`
7. Return a signed download URL (valid for 1 hour)

**Error cases**:
| Case | Response |
|------|----------|
| No shifts in range | Return error: `NO_DATA` with message |
| Date range exceeds 90 days | Return error: `RANGE_TOO_LARGE` |
| PDF generation fails | Return error: `GENERATION_FAILED`, log details server-side |

**Timeout**: 120 seconds (large binders with many photos may be slow).

**Memory**: 512MB minimum (photo processing is memory-intensive).


### `deleteAccount`

Full account deletion for owners. Cascading delete of all associated data.

**Auth**: Owner role only. Must match the requesting user's own account.

**Input**:
| Param | Type | Notes |
|-------|------|-------|
| confirmPhrase | string | Must exactly match `DELETE MY KITCHEN` |

**Process**:
1. Validate confirmation phrase
2. Delete all documents: location, shifts, logEntries, templates, credentials, overrides, staffInvites (all where `locationId` matches)
3. Delete all Cloud Storage files under `locations/{locationId}/`
4. Update linked staff user documents: set `locationId` to null
5. Delete the owner's user document
6. Delete the Firebase Auth record

Uses Firestore recursive delete. This is irreversible.

**Timeout**: 60 seconds.


### `removeStaff`

Removes a staff member from the location.

**Auth**: Owner role only.

**Input**:
| Param | Type | Notes |
|-------|------|-------|
| userId | string | The staff member to remove |

**Process**:
1. Verify the target user is linked to the owner's location
2. Set `locationId` to null on the staff user's document
3. Credential records remain (they belong to the location, not the user)


## Scheduled Cloud Functions

Cron-triggered via Cloud Scheduler.

### `checkCredentialExpiry`

Runs daily. Evaluates all credentials and dispatches SMS alerts.

**Schedule**: Every day at 08:00 UTC.

**Process**:
1. Query all `credentials` where `expiresAt` is within 60 days from now or already past
2. For each credential, compute which alert tier applies: 60d, 30d, 14d, 7d, or expired
3. Compare against `lastAlertSent` -- only send if the tier has changed since last alert
4. For each new alert:
   - Send SMS to the credential holder (look up phone from `users` doc)
   - Send SMS to the location owner
   - Update `lastAlertSent` on the credential document
   - Update `status` field (`valid`, `expiring_soon`, `expired`)
5. Log all alerts sent for monitoring

See `13_SMS_Notifications.md` for message templates and SMS provider configuration.

**Timeout**: 300 seconds (must process all locations).

**Batch size**: Process credentials in batches of 50 to avoid memory issues at scale.


### `cleanupExpiredExports`

Runs daily. Removes old PDF exports from Cloud Storage.

**Schedule**: Every day at 02:00 UTC.

**Process**:
1. List all files under `locations/*/exports/`
2. Delete files older than 7 days

Exported PDFs are ephemeral -- the user downloads them when generated. No need to retain.


## Triggered Cloud Functions

Fired by Firestore document events.

### `onShiftClose`

Triggered when a shift document's `status` field changes to `closed`.

**Trigger**: `onUpdate` on `locations/{locationId}/shifts/{shiftId}`

**Process**:
1. Verify status changed from `open` to `closed` (ignore other updates)
2. Read all `logEntries` for the shift
3. Compute summary stats: `totalItems`, `completedItems`, `flaggedItems`, `photoCount`
4. Write summary map back to the shift document

This ensures summary data is consistent even if the client disconnects during close.


## Cloud Storage Security Rules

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

Note: Storage rules reference Firestore documents, which adds latency to storage operations. Acceptable for V1 scale.


## Gaps & Assumptions

| Item | Detail |
|------|--------|
| **PDF library** | Not specified. `pdf-lib` is lightweight but limited for complex layouts. Puppeteer with HTML templates is more flexible but requires more memory. Recommend deciding during implementation. |
| **SMS provider for alerts** | `checkCredentialExpiry` needs to send SMS outside of Firebase Auth. Twilio is the likely choice but not confirmed. See `13_SMS_Notifications.md`. |
| **Cloud Function region** | Not specified. Default to `us-central1`. Should match Firestore location for lowest latency. |
| **Recursive delete limits** | Firestore recursive delete has a limit of ~500 deletes per second. For an account with many shifts, `deleteAccount` may need to run as a batched background job rather than a synchronous callable. |
| **Export storage costs** | PDF exports stored for 7 days before cleanup. At V1 scale this is negligible. Monitor if adoption grows. |
| **Rate limiting on callables** | No rate limiting beyond Firebase Auth on callable functions. A malicious user could spam `generatePDF`. Consider adding per-user rate limits if abuse is observed. |  
