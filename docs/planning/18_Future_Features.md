## Overview

This file catalogs features explicitly deferred from V1. Each item was considered during the PRD process and intentionally excluded to keep the launch scope tight. Items are grouped by theme and rated by complexity and expected demand. This document serves as a roadmap backlog -- nothing here is committed, but the V1 architecture has been designed to avoid blocking any of these additions.


## Dependencies

- All V1 files (00-17) -- future features build on the V1 foundation
- `06_Location_Setup.md` -- Multi-location upgrade path is pre-planned in the data model


## Monetization & Pricing

### Paid Subscription Tiers

**What**: Freemium model with a paid tier unlocking multi-location, advanced exports, and priority support.
**Why deferred**: V1 launches free to maximize adoption and validate product-market fit before introducing pricing friction.
**Complexity**: Medium. Requires Stripe integration, business entity, pricing page, and gating logic.
**Prerequisite**: Multi-location support (below). Single-location free tier, multi-location paid tier is the natural pricing lever.
**Data model impact**: Add `subscription` field to `users` or `locations` document. No schema changes needed beyond that.

### Suggested Pricing Structure (Not Validated)

| Tier | Price | Includes |
|------|-------|----------|
| Free | $0 | 1 location, all core features |
| Pro | $15-25/month | Up to 5 locations, date-range PDF export, priority support |
| Team | $40-60/month | Unlimited locations, manager role, analytics |

Pricing requires market validation. These are starting points based on competitive analysis of food service compliance tools.


## Multi-Location Management

### Multi-Location Dashboard

**What**: Owners with multiple trucks or kitchens manage them from a single account with a location switcher.
**Why deferred**: V1 nails the single-location experience first. Multi-location is the growth and monetization lever.
**Complexity**: Medium. Data model is already prepared (see `06_Location_Setup.md` upgrade path).
**Key changes**: `users.locationId` becomes an array, add location switcher to the UI, update all queries to accept selected locationId, update security rules to check array membership.

### Cross-Location Reporting

**What**: Aggregated view across all locations -- completion rates, flagged items, credential status.
**Why deferred**: Requires multi-location first, plus analytics infrastructure.
**Complexity**: High. Aggregation queries across locations, dashboard redesign.


## Roles & Permissions

### Manager Role

**What**: A middle tier between Owner and Staff. Can view all shifts, manage templates, and view all credentials, but cannot manage billing or delete the account.
**Why deferred**: Two roles (Owner, Staff) are sufficient for teams of 1-8. Manager role adds complexity to permission checks throughout the app.
**Complexity**: Medium. Touches security rules, permission matrix, and UI conditionals in every feature.

### Granular Permissions

**What**: Custom permission sets per user rather than fixed roles.
**Why deferred**: Over-engineering for V1's target team size. Introduces significant UX complexity.
**Complexity**: High.


## Notifications & Communication

### Push Notifications

**What**: In-app and device push notifications for credential expirations, shift reminders, and team updates.
**Why deferred**: SMS handles critical alerts for V1. Push requires Firebase Cloud Messaging setup, notification permission flows, and a notification preferences UI.
**Complexity**: Medium.

### SMS Staff Invitations

**What**: Send an SMS to invited staff with a link to download/open KitchenBinder and claim their invite.
**Why deferred**: V1 relies on verbal handoff (owner tells staff to sign up). SMS invites add cost and require deep link infrastructure.
**Complexity**: Low-Medium. Twilio is already integrated for credential alerts; this adds a new message template and a deep link handler.

### In-App Notification Center

**What**: A notification feed showing credential warnings, shift activity, and system updates within the app.
**Why deferred**: Adds a new data model (notifications collection), UI surface, and read/unread tracking. Not essential when the team is 1-8 people in the same kitchen.
**Complexity**: Medium.


## Analytics & Reporting

### Completion Rate Trends

**What**: Charts showing shift completion rates over time -- daily, weekly, monthly. Spot declining compliance before it becomes an inspection issue.
**Why deferred**: Requires charting library, aggregation logic, and a new analytics screen. V1 focuses on data capture, not data analysis.
**Complexity**: Medium.

### Flagged Item Reports

**What**: Dashboard showing most frequently flagged items across shifts. Identifies recurring problem areas (e.g., walk-in cooler consistently out of range).
**Why deferred**: Same as above -- analytics layer on top of V1 data.
**Complexity**: Medium.

### Export to CSV/Excel

**What**: Export raw shift data as CSV for use in spreadsheets or external reporting tools.
**Why deferred**: PDF covers the primary use case (inspector-ready packet). CSV is a power-user request.
**Complexity**: Low.


## Template Enhancements

### Community Template Library

**What**: Operators can share their custom templates publicly. Others can browse and copy templates from the community.
**Why deferred**: Requires content moderation, a public template collection, and search/browse UI. Premature before V1 validates the template model.
**Complexity**: High.

### Template Update Notifications

**What**: When system templates are updated (city inspection rules change), notify owners who copied the old version and offer a diff view.
**Why deferred**: Requires template versioning, diff logic, and a notification mechanism. See `08_Template_Engine.md` for current update behavior.
**Complexity**: Medium.

### Spanish-Language Templates

**What**: Offer all system templates in Spanish. Significant portion of food truck operators are Spanish-speaking.
**Why deferred**: Requires professional translation of all template items and a language selector in the app. High impact but not V1.
**Complexity**: Medium (translation effort, not code complexity).

### Conditional Template Items

**What**: Items that appear or hide based on previous answers (e.g., "Is the fryer in use today?" -- if yes, show fryer cleaning tasks).
**Why deferred**: Adds branching logic to the template engine and shift logging UI. Significantly increases complexity of both the editor and the runtime.
**Complexity**: High.


## Credential Enhancements

### Certification Provider Integration

**What**: Connect to ServSafe, state food handler card databases, or other providers to auto-verify credential status and pull expiration dates.
**Why deferred**: No public APIs exist for most state food handler programs. Would require per-provider integration work. Very high value if achievable.
**Complexity**: High (per-provider).

### Credential Renewal Reminders with Scheduling Links

**What**: Include links to local testing centers or renewal websites in expiration alert SMS messages.
**Why deferred**: Requires per-city research on renewal processes and testing center URLs. Content maintenance burden.
**Complexity**: Low (code), Medium (content curation).


## Platform & Experience

### Dark Mode

**What**: Dark color scheme option.
**Why deferred**: Kitchen environments are well-lit. Low demand expected at launch. See `04_UI_Design_System.md`.
**Complexity**: Low. shadcn/ui and Tailwind support dark mode natively.

### Native Mobile App

**What**: React Native or native iOS/Android apps instead of (or in addition to) the PWA.
**Why deferred**: PWA provides a good enough mobile experience for V1, with the benefit of zero app store friction. Native apps add significant build and maintenance cost.
**Complexity**: High.

### Desktop Web Experience

**What**: Optimized layout for desktop/tablet screens, particularly for owners doing admin work (template editing, credential management, PDF review).
**Why deferred**: V1 is mobile-first with a max-width constraint. Desktop is a nice-to-have for admin tasks but not critical.
**Complexity**: Low-Medium. Responsive layout work, no new features.

### Background Photo Sync

**What**: Continue uploading queued photos when the app is backgrounded or the screen is locked.
**Why deferred**: Requires Background Sync API, which has inconsistent browser support (Chrome yes, Safari no). See `15_Offline_Sync.md`.
**Complexity**: Low (code), uncertain (browser support).


## Integrations

### POS System Integration

**What**: Pull sales data from Square, Toast, Clover, or other POS systems to correlate compliance activity with revenue.
**Why deferred**: Different integration per POS provider. Unclear value proposition for V1's compliance focus.
**Complexity**: High (per-provider).

### Scheduling Integration

**What**: Sync with 7shifts, Homebase, or other scheduling tools to auto-populate who is working each shift.
**Why deferred**: Adds dependency on third-party APIs. V1 doesn't track per-shift staffing beyond opener/closer.
**Complexity**: Medium (per-provider).

### Supplier Document Management

**What**: Upload and track supplier certifications, delivery receipts, and product spec sheets.
**Why deferred**: Broadens scope beyond daily shift operations. Important for full compliance but not the daily pain point V1 solves.
**Complexity**: Medium.


## Operations

### Admin Dashboard

**What**: Internal admin panel for KitchenBinder operators to view usage metrics, manage system templates, and handle support requests.
**Why deferred**: At V1 scale (< 100 locations), admin tasks can be handled via Firebase Console and direct Firestore queries.
**Complexity**: Medium.

### Automated City Rule Monitoring

**What**: Scrape or monitor city health department websites for inspection criteria changes and flag when system templates may be outdated.
**Why deferred**: Most cities don't publish machine-readable inspection criteria. Manual annual review is sufficient for 5 cities.
**Complexity**: High (reliability), Low (value at V1 scale).


## Gaps & Assumptions

| Item | Detail |
|------|--------|
| **Prioritization** | Items are grouped by theme, not by priority. Actual build order should be determined by user feedback and usage data post-launch. Multi-location and paid tiers are the most likely first additions. |
| **Complexity ratings** | Ratings are relative to V1 scope. "Low" means days, "Medium" means 1-2 weeks, "High" means weeks to months. |
| **Revenue timeline** | No revenue target or timeline is set. V1 is a validation vehicle. Pricing should be introduced only after confirming product-market fit with free users. |
| **Competitive landscape** | Features like analytics, integrations, and multi-location are offered by enterprise compliance tools (Jolt, Zenput/Crunchtime). KitchenBinder competes on simplicity and price, not feature parity. |  
