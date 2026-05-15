▸ Extended thinking (2405 chars)  
## Overview

KitchenBinder is a mobile-first compliance workspace for food trucks, delivery-only kitchens, commissaries, and small commercial kitchens. It replaces scattered paper temperature logs, cleaning checklists, staff certificates, and supplier documents with a single daily operating record that shift leads complete from a phone.

The core value loop: shift leads open a shift, complete checklist items with timestamped photo evidence, close the shift -- and those records accumulate into an inspector-ready binder the owner can export as a PDF or shareable link at any time.

V1 launches as a free product targeting five cities: Los Angeles, Houston, Austin, Miami, and Portland.


## Tech Stack

| Layer | Technology | Notes |
|-------|-----------|-------|
| Frontend | React 19 + Vite + TypeScript | PWA, mobile-first |
| Styling | Tailwind CSS 4 + shadcn/ui | Teal/amber palette, Inter font |
| Database | Cloud Firestore | Built-in offline persistence |
| Auth | Firebase Auth | Phone/SMS verification |
| Storage | Firebase Cloud Storage | Photo uploads with compression |
| Backend | Firebase Cloud Functions | PDF generation, scheduled alerts |
| SMS | Firebase Auth (auth codes), separate provider TBD (credential alerts) |
| Hosting | Firebase Hosting | |


## Architecture Summary

```
┌─────────────────────────────────────────────┐
│  React PWA (Vite + Tailwind + shadcn/ui)    │
│  ├── Offline-first with Firestore cache     │
│  ├── Local photo queue (compressed)         │
│  └── Service worker for PWA install         │
├─────────────────────────────────────────────┤
│  Firebase Services                          │
│  ├── Auth (phone/SMS)                       │
│  ├── Firestore (all app data)              │
│  ├── Cloud Storage (photos, certificates)   │
│  └── Cloud Functions                        │
│      ├── PDF generation (server-side)       │
│      ├── Credential expiration cron         │
│      └── SMS alert dispatch                 │
└─────────────────────────────────────────────┘
```


## Core Concepts

| Concept | Description |
|---------|-------------|
| **Shift** | The core unit of work. A time-bounded container for all logs, checks, and photos captured during a work period. |
| **Template** | A reusable checklist definition tied to a kitchen type and city. Owners start from curated starter templates and customize. |
| **Credential** | A per-person document (food handler permit, ServSafe cert, business license) with an expiration date and photo of the certificate. |
| **Override** | When an owner assigns a shift lead with an expired credential, the system captures a full audit trail: reason, approver, timestamp, days past expiration. Permanent record. |
| **Binder** | The exportable PDF packet containing shift logs, photos, credentials, and overrides for a configurable date range. The product's primary compliance artifact. |


## Roles

Two roles for V1. See `01_Auth.md` for full permissions matrix.

| Role | Access |
|------|--------|
| **Owner** | Full access. Manages settings, templates, staff, credentials, locations. Views all data. Exports binders. |
| **Staff** | Logs shift entries (checklist items, temps, photos). Views own credentials and active shift. Cannot modify templates or manage other staff. |


## Offline Behavior

Firestore's built-in offline persistence handles all text data (checklist ticks, temperature entries, shift open/close). Photos are compressed client-side (80% quality, max 1200px wide) and queued locally, syncing automatically when connectivity returns. The app functions identically offline for core shift logging. See `15_Offline_Sync.md` for full details.


## Launch Cities (V1)

Curated inspection templates ship for these five markets at launch. See `17_City_Inspection_Rules.md` for template sourcing and structure.

1. Los Angeles
2. Houston
3. Austin
4. Miami
5. Portland


## File Structure

| File | Description |
|------|-------------|
| `00_README.md` | This file. Project overview, tech stack, architecture. |
| `01_Auth.md` | Phone/SMS authentication, roles, permissions, session handling. |
| `02_Database_Schema.md` | Firestore collections, field definitions, indexes, relationships. |
| `03_API_Endpoints.md` | Cloud Functions endpoints for PDF generation, alerts, and admin operations. |
| `04_UI_Design_System.md` | Colors, typography, component specs, mobile-first layout patterns. |
| `05_Onboarding.md` | Three-screen signup flow: kitchen type, city, first shift template. |
| `06_Location_Setup.md` | Single-location configuration for V1 with multi-location upgrade path. |
| `07_Staff_Management.md` | Adding/removing staff, assigning roles, linking credentials to people. |
| `08_Template_Engine.md` | Starter templates per kitchen type and city, owner customization, versioning. |
| `09_Shift_Lifecycle.md` | Opening, closing, and managing shifts. Active shift as default view. |
| `10_Shift_Logging.md` | Checklist completion, temperature entries, cleaning task logging within a shift. |
| `11_Photo_Capture.md` | Timestamped photo evidence, compression, local queuing, storage. |
| `12_Credential_Tracking.md` | Per-person credentials, expiration tracking, hard block with override, audit trail. |
| `13_SMS_Notifications.md` | Escalating credential expiration alerts (60/30/14/7 days) via SMS. |
| `14_PDF_Export.md` | Inspector-ready binder generation: single shift and date-range exports. |
| `15_Offline_Sync.md` | Firestore offline persistence, photo queue, sync conflict handling. |
| `16_Dashboard.md` | Home screen, active shift card, credential status summary, recent activity. |
| `17_City_Inspection_Rules.md` | Per-city template curation process, rule structure, and maintenance. |
| `18_Future_Features.md` | Deferred items: multi-location, paid tiers, integrations, analytics. |


## Build Sequence

The numbered file order reflects implementation dependencies:

1. **Foundation** (files 00-04): Auth, schema, API surface, and design system. Everything else builds on these.
2. **Setup flows** (files 05-07): Onboarding, location, and staff management. Required before any shift work.
3. **Core loop** (files 08-11): Templates, shift lifecycle, logging, and photos. This is the product's daily heartbeat.
4. **Compliance layer** (files 12-14): Credentials, alerts, and PDF export. The features that make this a compliance tool rather than a generic checklist app.
5. **Infrastructure** (files 15-16): Offline sync and dashboard. Cross-cutting concerns that polish the experience.
6. **Content** (file 17): City-specific rules. Can be populated in parallel with development.


## Key Constraints

- **V1 is free** -- no payment infrastructure, no Stripe, no pricing tiers. Monetization is deferred.
- **Single location per account in V1** -- multi-location is the natural paid upgrade path.
- **Manually curated city templates** -- no scraping, no AI generation. Human-reviewed for regulatory accuracy.
- **1-year data retention with archival** -- active data for 1 year, then archived to cold storage.
- **Photo cap: 20 per shift** -- compressed to 80% quality, max 1200px wide. Prevents unbounded storage.
- **SMS for critical alerts only** -- credential expiration reminders. No in-app notification system for V1.


## Gaps & Assumptions

| Gap | Default Applied | Details |
|-----|----------------|---------|
| SMS provider for credential alerts | TBD | Firebase Auth handles auth SMS. A separate provider (likely Twilio) is needed for credential expiration alerts. Decision deferred to `13_SMS_Notifications.md`. |
| Data archival mechanism | Not specified | PRD says 1-year active + archival, but no archival strategy defined. Flagged in `02_Database_Schema.md`. |
| Shareable link format | TBD | PRD mentions "PDF or shareable link" for binder export. Link implementation not detailed. Flagged in `14_PDF_Export.md`. |
| PWA install prompt timing | After first shift completed | No specification in PRD. Defaulting to prompting after the user completes their first shift, when value is proven. |
| Max staff per account | 20 | PRD says target kitchens are 1-8 people. Setting a reasonable ceiling. |
| Template versioning on edit | Existing shifts keep snapshot | When an owner edits a template, in-progress and completed shifts retain the version they started with. |
| Photo storage budget | ~500MB per location per year | Based on 20 photos/shift x 365 days x ~70KB compressed. Flagged in `11_Photo_Capture.md`. |


## Non-Goals for V1

These are explicitly out of scope. See `18_Future_Features.md` for details.

- Multi-location management
- Paid subscription tiers
- Third-party integrations (POS, scheduling, accounting)
- In-app messaging or chat
- Analytics or trend reporting
- Supplier document management (beyond basic credential uploads)
- Automated inspection rule updates
- White-labeling or branding customization
- Web desktop experience (mobile-first only)  
