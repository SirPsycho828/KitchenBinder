## Overview

KitchenBinder uses phone number authentication via Firebase Auth. Users sign up and log in with SMS verification codes -- no passwords, no email, no social login. This matches how food truck and small kitchen operators work: quick, phone-native, no credentials to remember mid-shift.

Two roles exist in V1: Owner and Staff. The Owner creates the account during onboarding; Staff members are invited by the Owner and authenticate with their own phone numbers.


## Dependencies

- `02_Database_Schema.md` -- User document structure, role storage
- `05_Onboarding.md` -- Post-auth first-time setup flow
- `07_Staff_Management.md` -- Staff invitation and account linking


## Auth Flow

### Owner Signup

1. User enters phone number
2. Firebase Auth sends SMS verification code
3. User enters code, Firebase creates auth record
4. App checks Firestore for existing user document -- none found, so this is a new signup
5. App creates user document in `users` collection with role `owner`
6. Redirect to onboarding flow (see `05_Onboarding.md`)

### Staff Signup

1. Owner adds a staff member by phone number in Staff Management (see `07_Staff_Management.md`)
2. System creates a pending `staffInvites` document with that phone number
3. When that person opens the app and authenticates with their phone number, the app detects the matching invite
4. App creates user document with role `staff`, links to the owner's location
5. Invite document marked as claimed
6. Staff member lands on the active shift view (or dashboard if no shift is active)

### Returning Login

1. User enters phone number
2. Firebase Auth sends SMS verification code
3. User enters code, Firebase validates
4. App loads existing user document from Firestore
5. Route based on role and state: active shift (if one exists), dashboard otherwise


## Phone Number Handling

- Store phone numbers in E.164 format (`+15551234567`) everywhere -- Firestore, invite records, display
- Firebase Auth normalizes to E.164 automatically
- Display format: `(555) 123-4567` in the UI, stripped to E.164 for all lookups and storage
- Country code selector on the phone input, defaulting to US (+1)
- V1 supports US phone numbers only. International is a post-MVP consideration (see `18_Future_Features.md`)


## Roles & Permissions

Roles are stored on the user document in Firestore, not in Firebase Auth custom claims. This keeps the system simple and avoids the propagation delay of custom claims for a small-team product.

### Permission Matrix

| Action | Owner | Staff |
|--------|:-----:|:-----:|
| **Shifts** | | |
| Open/close shift | Yes | Yes |
| Log checklist items, temps, photos | Yes | Yes |
| View all shifts (history) | Yes | Own shifts only |
| Delete a shift | Yes | No |
| **Templates** | | |
| View active templates | Yes | Yes |
| Create/edit/delete templates | Yes | No |
| **Staff** | | |
| Invite/remove staff | Yes | No |
| View staff list | Yes | No |
| **Credentials** | | |
| Add/edit own credentials | Yes | Yes |
| View own credentials | Yes | Yes |
| Add/edit credentials for any staff | Yes | No |
| View all staff credentials | Yes | No |
| Override expired credential block | Yes | No |
| **Location** | | |
| Edit location settings | Yes | No |
| **Export** | | |
| Export PDF binder | Yes | No |
| Export single shift PDF | Yes | Yes (own shifts) |
| **Account** | | |
| Delete account | Yes | No |
| Remove self from location | No | Yes |


## Session Management

- Firebase Auth manages session tokens automatically via the Firebase SDK
- Sessions persist across app restarts (default Firebase behavior for mobile web)
- No explicit session timeout for V1 -- Firebase Auth tokens auto-refresh
- Signing out clears local Firestore cache and any queued photos (user is warned before signout if unsynced data exists)
- If a user's account is deleted by the Owner (via staff removal), their next API call returns an auth error and the app redirects to a "removed from location" screen


## Firestore Security Rules

Authorization is enforced at the Firestore security rules level, not just in the UI. Key rules:

### User Documents
- A user can read/write their own user document
- An owner can read user documents for staff linked to their location

### Location Data (shifts, templates, credentials)
- All reads/writes require the user to be authenticated and linked to the location
- Write operations on templates, staff, and location settings require the `owner` role
- Shift log writes are allowed for any authenticated user linked to the location
- Credential writes: users can write their own; owners can write any staff member's

### Staff Invites
- Only owners can create invite documents
- Invite documents are readable by the system during the signup flow (matched by phone number)

### Override Records
- Only owners can create override documents
- Override documents are immutable once created (no updates, no deletes)

The exact security rules will be derived from `02_Database_Schema.md` collection structure. Every collection needs rules -- no collection should default to open.


## Account Deletion

- Owner can delete their entire account, which removes:
  - Their user document
  - The location document and all subcollections (shifts, templates, credentials)
  - All staff invites
  - All photos in Cloud Storage for that location
  - Their Firebase Auth record
- This is a destructive, irreversible action. Require confirmation with a typed phrase (e.g., "DELETE MY KITCHEN").
- Staff members linked to the deleted location see a "location no longer exists" message on next open and are signed out.

- Staff can remove themselves from a location, which:
  - Unlinks them from the location
  - Preserves their credential records (owned by the location, not the user)
  - Does not delete their Firebase Auth record (they could be re-invited)


## Rate Limiting & Abuse Prevention

- Firebase Auth has built-in rate limiting on SMS sends (default: 5 SMS per phone number per 10 minutes)
- reCAPTCHA verification is enabled for phone auth to prevent SMS pumping
- No additional rate limiting needed for V1 at expected scale (sub-1000 users)
- Monitor Firebase Auth usage dashboard for anomalous SMS volume


## Error States

| Scenario | Behavior |
|----------|----------|
| Invalid phone number format | Client-side validation before sending to Firebase. Show inline error. |
| SMS code expired (after 5 min) | Show "Code expired" with a resend option. |
| SMS not received | Show "Didn't get a code?" after 30 seconds with resend option. Max 3 resends per attempt. |
| Phone number already linked to a different location | V1: block signup with message "This number is already registered." One phone = one account. |
| Staff authenticates but no invite exists | Treat as a new owner signup -- route to onboarding. |
| Firebase Auth outage | Show "Unable to verify your phone number. Please try again." No offline auth fallback. |
| User document missing after auth | Treat as corruption. Log error, sign user out, prompt to contact support. |


## Gaps & Assumptions

| Item | Detail |
|------|--------|
| **SMS cost** | Firebase Auth phone SMS is billed per verification (~$0.01-0.06/SMS depending on region). At V1 scale this is negligible, but should be monitored. No budget cap specified in PRD. |
| **Phone number changes** | No mechanism for a user to change their phone number in V1. If they get a new number, the owner must remove the old staff record and re-invite. Flagged as a UX gap. |
| **Multi-device sessions** | Firebase Auth allows concurrent sessions on multiple devices by default. No restriction applied for V1. A shift lead could theoretically be logged in on two phones. |
| **Account recovery** | If a user loses access to their phone number, there is no recovery path in V1. The owner would need to remove and re-invite them with a new number. |
| **Custom claims vs Firestore roles** | Chose Firestore document roles over Firebase Auth custom claims for simplicity. If performance becomes an issue with security rule reads, migrate to custom claims post-MVP. |
| **International phone numbers** | V1 is US-only. The country code selector is present in the UI but only US (+1) is enabled. International support requires SMS cost analysis per country. |  
