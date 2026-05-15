## Overview

SMS notifications alert owners and staff when credentials are approaching expiration or have expired. Alerts follow an escalating schedule at 60, 30, 14, and 7 days before expiration, plus a final alert on the expiration date itself. SMS is the only notification channel in V1 -- there is no in-app notification system, no push notifications, and no email. This matches how small kitchen teams communicate: text messages get read, app notifications get ignored.


## Dependencies

- `02_Database_Schema.md` -- `credentials.lastAlertSent`, `credentials.status` fields
- `03_API_Endpoints.md` -- `checkCredentialExpiry` scheduled Cloud Function
- `12_Credential_Tracking.md` -- Credential status definitions and expiration logic
- `01_Auth.md` -- User phone numbers for SMS delivery


## SMS Provider

Firebase Auth handles SMS for authentication (verification codes). A separate SMS provider is needed for credential alert messages, since Firebase Auth's SMS capability is limited to auth flows.

**Recommended: Twilio**

| Consideration | Detail |
|---------------|--------|
| Why Twilio | Mature API, Node.js SDK, reliable US delivery, straightforward pricing |
| Pricing | ~$0.0079 per outbound SMS (US) + $1.00/month per phone number |
| Phone number | One dedicated Twilio number for all outbound alerts |
| Integration | Twilio Node.js SDK called from Cloud Functions |

Alternative: Firebase Extensions for Twilio (pre-built integration). Either approach works. The key constraint is that the SMS provider must be callable from Cloud Functions.

### Twilio Setup Requirements

1. Twilio account with a provisioned US phone number
2. Account SID and Auth Token stored in Cloud Functions environment config (not in client code)
3. Twilio Node.js SDK installed as a Cloud Functions dependency


## Alert Schedule

When a credential's expiration date approaches, alerts are sent at these thresholds:

| Tier | Trigger | `lastAlertSent` Value |
|------|---------|----------------------|
| 60-day warning | Expiration within 60 days | `60d` |
| 30-day warning | Expiration within 30 days | `30d` |
| 14-day warning | Expiration within 14 days | `14d` |
| 7-day warning | Expiration within 7 days | `7d` |
| Expired | Expiration date has passed | `expired` |

Each tier triggers at most one SMS. The `lastAlertSent` field on the credential document prevents duplicate sends.

### Tier Progression Logic

The daily cron function computes the current tier based on days until expiration:

```
daysUntilExpiry = credential.expiresAt - today

if daysUntilExpiry < 0:       currentTier = "expired"
elif daysUntilExpiry <= 7:     currentTier = "7d"
elif daysUntilExpiry <= 14:    currentTier = "14d"
elif daysUntilExpiry <= 30:    currentTier = "30d"
elif daysUntilExpiry <= 60:    currentTier = "60d"
else:                          currentTier = null (no alert)
```

An SMS is sent only when `currentTier != credential.lastAlertSent`. After sending, `lastAlertSent` is updated to `currentTier`.

If a credential is created already within a tier window (e.g., someone adds a credential expiring in 10 days), the appropriate tier fires on the next daily run.


## Alert Recipients

Each alert sends two SMS messages:

1. **To the credential holder** -- the staff member or owner whose credential is expiring
2. **To the location owner** -- so they know a team member's credential needs attention

If the credential belongs to the owner, only one SMS is sent (to the owner).

Phone numbers are looked up from the `users` collection using the credential's `userId` and the location's `ownerId`.


## Message Templates

Messages are concise and actionable. All messages identify the app, the person, and the credential.

### Warning Messages (60d, 30d, 14d, 7d)

**To credential holder:**
```
KitchenBinder: Your {credentialType} expires in {daysUntilExpiry} days ({expirationDate}). Renew soon to stay shift-ready.
```

**To owner (when different from holder):**
```
KitchenBinder: {staffName}'s {credentialType} expires in {daysUntilExpiry} days ({expirationDate}).
```

### Expired Message

**To credential holder:**
```
KitchenBinder: Your {credentialType} expired on {expirationDate}. You cannot open shifts until it is renewed.
```

**To owner (when different from holder):**
```
KitchenBinder: {staffName}'s {credentialType} expired on {expirationDate}. An override is required for them to open shifts.
```

### Template Variables

| Variable | Source | Example |
|----------|--------|---------|
| `{credentialType}` | Credential type display label (or `customLabel` for `other` type) | "Food Handler Card" |
| `{daysUntilExpiry}` | Computed from `expiresAt` | "14" |
| `{expirationDate}` | `expiresAt` formatted as `MMM D, YYYY` in location timezone | "Jun 15, 2026" |
| `{staffName}` | `users.displayName` for the credential holder | "James Wilson" |

If `displayName` is empty, fall back to the phone number in display format.


## Cloud Function: `checkCredentialExpiry`

Defined in `03_API_Endpoints.md`. This section details the implementation logic.

### Execution Flow

1. Query all `credentials` where `expiresAt` <= 60 days from now
2. Process in batches of 50 to manage memory
3. For each credential:
   a. Compute `currentTier`
   b. Skip if `currentTier == lastAlertSent` (already sent this tier)
   c. Skip if `currentTier == null` (not in any alert window)
   d. Look up credential holder's phone from `users` collection
   e. Look up location owner's phone from `users` via `locations.ownerId`
   f. Send SMS to holder
   g. Send SMS to owner (if different from holder)
   h. Update credential: set `lastAlertSent` to `currentTier`, update `status`
4. Log summary: total credentials checked, alerts sent, errors

### Error Handling

| Scenario | Behavior |
|----------|----------|
| Twilio API returns error for one SMS | Log the error, continue processing remaining credentials. Do NOT update `lastAlertSent` for that credential (so it retries next day). |
| User document not found for credential | Log warning, skip this credential. Likely orphaned data from a removed staff member. |
| Twilio rate limit hit | The function processes in batches with a small delay between batches. At V1 scale (< 1000 credentials), rate limits are unlikely. |
| Function timeout (300s limit) | At 50 credentials per batch with ~200ms per SMS, the function can handle ~750 credentials per run. Sufficient for V1. |

### Idempotency

The `lastAlertSent` check ensures the function is safe to run multiple times per day without sending duplicate messages. If the function crashes mid-run, the next execution picks up where it left off because only processed credentials have their `lastAlertSent` updated.


## Credential Expiration Date Changes

When an owner or staff member updates a credential's `expiresAt` date:

1. Client-side code resets `lastAlertSent` to null
2. Client-side code recomputes `status` based on the new date
3. On the next daily cron run, the credential is evaluated fresh against the new date
4. If the new date puts it in an alert window, the appropriate tier fires

This means renewing a credential (setting a future expiration) stops all alerts immediately, since `lastAlertSent` resets and the new date falls outside the 60-day window.


## SMS Opt-Out

V1 does not include an SMS opt-out mechanism. All users with credentials receive alerts.

Justification: these are compliance-critical notifications, not marketing. The alerts protect the user and the business from operating with expired credentials. An opt-out would undermine the product's core value proposition.

If legal or user demand requires opt-out, the simplest implementation is a boolean `smsOptOut` field on the `users` document, checked before sending. This is deferred to post-MVP.


## Monitoring

Track the following for operational health:

| Metric | How |
|--------|-----|
| SMS sent per day | Log count in Cloud Function, review in Cloud Logging |
| SMS delivery failures | Twilio delivery status callbacks (webhook) or periodic Twilio dashboard review |
| Credentials approaching expiration | Query `credentials` where `status == expiring_soon`, display count in an admin view (post-MVP) |
| Monthly SMS cost | Twilio dashboard. At V1 scale: ~$5-20/month estimated. |

### Cost Estimate

| Assumption | Value |
|------------|-------|
| Locations at launch | 50 |
| Avg credentials per location | 6 |
| Credentials expiring per month | ~10% = 30 |
| SMS per expiring credential | 5 tiers x 2 recipients = 10 |
| SMS per month | ~300 |
| Cost per SMS | $0.0079 |
| **Monthly SMS cost** | **~$2.37** |

Negligible at V1 scale. Revisit if adoption exceeds 500 locations.


## Gaps & Assumptions

| Item | Detail |
|------|--------|
| **Twilio vs alternatives** | Twilio is recommended but not confirmed. Amazon SNS, MessageBird, or Vonage are viable alternatives with similar pricing. The Cloud Function abstraction makes the provider swappable. |
| **SMS delivery to non-US numbers** | V1 is US-only (see `01_Auth.md`). International SMS pricing and regulations differ significantly. Not a concern for V1. |
| **Message character limits** | All templates are under 160 characters (single SMS segment). This keeps costs at one segment per message and avoids multi-part SMS complications. |
| **Timezone for "days until expiry"** | Days are computed in UTC. A credential expiring "today" in Pacific time might show as expired at 5pm UTC the day before. Acceptable imprecision for a daily-granularity feature. |
| **Alert fatigue** | Five tiers of alerts (60d, 30d, 14d, 7d, expired) may feel excessive for a single credential. However, the gaps between tiers are wide enough (30 days, then 16, then 7, then 7) that fatigue is unlikely. Monitor feedback post-launch. |
| **Sender ID** | Twilio assigns a phone number as the sender. No branded sender ID (e.g., "KitchenBinder") for V1. Branded sender IDs require carrier registration and add cost. |  
