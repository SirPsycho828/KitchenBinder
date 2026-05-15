## Overview

Onboarding takes a new owner from successful phone authentication to a working shift checklist in under two minutes. The flow is three screens: kitchen type, city selection, and template pick. The goal is immediate value -- the owner should be able to open their first shift within 60 seconds of completing onboarding.

Staff members do not go through onboarding. They authenticate, match against a pending invite, and land directly on the active shift or dashboard. See `01_Auth.md` for the staff signup flow.


## Dependencies

- `01_Auth.md` -- Phone auth must complete before onboarding begins
- `02_Database_Schema.md` -- Creates `users`, `locations`, and copies `templates` documents
- `04_UI_Design_System.md` -- Layout patterns, touch targets, typography
- `08_Template_Engine.md` -- System template structure and selection logic


## Entry Conditions

Onboarding triggers when ALL of these are true:

- User has successfully authenticated via Firebase Auth
- No existing `users` document found for their UID in Firestore
- No matching `staffInvites` document found for their phone number

If a `staffInvites` match is found, skip onboarding entirely and follow the staff claim flow in `01_Auth.md`.


## Screen 1: Kitchen Type

**Purpose**: Determine the operation type to filter relevant templates and set location metadata.

**Content**:
- Heading: "What kind of kitchen do you run?"
- Four large selection cards, one per type, single-select

| Option | Value | Description |
|--------|-------|-------------|
| Food Truck | `food_truck` | Mobile food vending |
| Ghost Kitchen | `ghost_kitchen` | Delivery-only kitchen |
| Commissary | `commissary` | Shared commercial kitchen |
| Small Kitchen | `small_kitchen` | Brick-and-mortar restaurant kitchen |

**Behavior**:
- Each card shows an icon and the label. No description text needed -- these are self-explanatory to the target audience.
- Tapping a card selects it (teal border + teal-50 background). Tapping again deselects.
- "Next" button at the bottom, disabled until a selection is made.
- Selection is held in local state, not written to Firestore yet.

**Layout**: 2x2 grid of cards, each card minimum 44px tall. Full-width "Next" button below.


## Screen 2: City Selection

**Purpose**: Match the operator to city-specific inspection templates.

**Content**:
- Heading: "Where are you based?"
- Subtext: "We'll set up your checklists based on local inspection requirements."
- Five city options for V1, displayed as a vertical list of radio-style rows

| Option | Value | Display |
|--------|-------|---------|
| Los Angeles | `la` | Los Angeles, CA |
| Houston | `houston` | Houston, TX |
| Austin | `austin` | Austin, TX |
| Miami | `miami` | Miami, FL |
| Portland | `portland` | Portland, OR |

- A final option at the bottom: "Other / I'll customize later" with value `generic`

**Behavior**:
- Single-select radio list. Tapping a row selects it.
- Selecting "Other" skips city-specific templates and loads universal defaults during template selection.
- "Next" button at the bottom, disabled until a selection is made.
- "Back" button or back arrow to return to Screen 1.

**Layout**: Vertical list, each row 56px tall with radio indicator on the left.


## Screen 3: Template Pick

**Purpose**: Give the owner a starting checklist they can use immediately.

**Content**:
- Heading: "Pick a starting checklist"
- Subtext: "You can customize this anytime."
- List of system templates filtered by the kitchen type and city code selected in Screens 1 and 2

**Template Query**:
```
templates where:
  source == "system"
  AND kitchenType == selectedType (or null for universal)
  AND (cityCode == selectedCity OR cityCode == null)
  AND isActive == true
```

Templates with a matching `cityCode` sort first, followed by universal templates (null cityCode).

**Each template row shows**:
- Template name (e.g., "Morning Prep -- LA Health Dept")
- Item count (e.g., "12 items")
- City badge if city-specific, or "Universal" badge if generic

**Behavior**:
- Single-select. Tapping a row selects it.
- A "Preview" link on each row expands an inline list of the template's items (collapsed by default). No navigation away from the screen.
- "Get Started" button at the bottom (primary, full-width), disabled until a template is selected.
- "Back" button to return to Screen 2.

**Layout**: Vertical list, each row 64px minimum (name + item count). Preview expansion adds scrollable item list below the selected row.


## Submission: What Happens on "Get Started"

All writes happen in a single Firestore batched write to ensure atomicity:

1. **Create `users` document**
   - `id`: Firebase Auth UID
   - `phone`: from auth
   - `displayName`: empty string (prompted to set later, not during onboarding)
   - `role`: `owner`
   - `locationId`: the new location's ID (pre-generated)
   - `createdAt`: now

2. **Create `locations` document**
   - `id`: pre-generated
   - `ownerId`: Firebase Auth UID
   - `name`: empty string (prompted to set later)
   - `type`: from Screen 1
   - `cityCode`: from Screen 2
   - `timezone`: inferred from city (see mapping below)
   - `activeShiftId`: null
   - `createdAt`: now

3. **Copy selected template to owner's templates**
   - Duplicate the system template document into `templates` collection
   - Set `locationId` to the new location ID
   - Set `source` to `custom` (it's now the owner's copy to edit)
   - Preserve all `items` from the system template

4. **Redirect to dashboard** with a prompt card suggesting "Open your first shift"

### City-to-Timezone Mapping

| City Code | Timezone |
|-----------|----------|
| `la` | `America/Los_Angeles` |
| `houston` | `America/Chicago` |
| `austin` | `America/Chicago` |
| `miami` | `America/New_York` |
| `portland` | `America/Los_Angeles` |
| `generic` | `America/Chicago` (default, editable in settings) |


## Skipped During Onboarding

These are intentionally deferred to reduce friction. The owner handles them later from Settings:

- **Display name / kitchen name** -- Prompted via a non-blocking card on the dashboard after first shift
- **Staff invitations** -- Available in Settings > Staff after onboarding
- **Credential setup** -- Available in the Credentials tab
- **Address** -- Optional field in Settings > Location
- **Additional templates** -- Available in Settings > Templates


## Error Handling

| Scenario | Behavior |
|----------|----------|
| No system templates match the type + city combination | Show universal templates only. If none exist at all, show an error: "We couldn't find templates for your setup. Contact support." This should never happen if template seeding is done correctly. |
| Firestore batched write fails | Show toast: "Something went wrong. Tap to retry." Keep all screen state so the user doesn't re-enter selections. Retry the same batched write. |
| User navigates away mid-onboarding (closes app) | No data was written yet (all writes happen on final submit). On next app open, auth check finds no user document, onboarding restarts from Screen 1. |
| User force-kills app after write but before redirect | Next app open finds the user document and location. Skip onboarding, go to dashboard. |


## Analytics Events

Track these for funnel analysis. Implementation details deferred, but capture at minimum:

| Event | When |
|-------|------|
| `onboarding_started` | Screen 1 loads |
| `kitchen_type_selected` | User taps Next on Screen 1. Include `type` value. |
| `city_selected` | User taps Next on Screen 2. Include `cityCode` value. |
| `template_previewed` | User expands a template preview. Include `templateId`. |
| `onboarding_completed` | Batched write succeeds. Include `type`, `cityCode`, `templateId`. |
| `onboarding_abandoned` | User closes app or signs out during onboarding. Include last screen reached. |


## Gaps & Assumptions

| Item | Detail |
|------|--------|
| **Display name prompt timing** | PRD doesn't specify when to ask for the owner's name or kitchen name. Assumed: non-blocking card on dashboard after first visit, not during onboarding. |
| **Template seeding** | System templates must exist in Firestore before any user signs up. A seeding script or Cloud Function is needed. Not defined in the PRD. See `17_City_Inspection_Rules.md` for template content. |
| **Generic city fallback** | Users selecting "Other" get universal templates only. If KitchenBinder expands to more cities, this list grows. Consider a searchable city input post-MVP. |
| **Onboarding re-entry** | If the batched write partially fails (unlikely with Firestore batches, but possible with network issues), the user could end up with orphaned data. Mitigation: on next app open, check for a user doc with no location -- if found, delete it and restart onboarding. |
| **Template count per combination** | Assumed 1-3 system templates per kitchen type + city combination. If the list grows large, the template pick screen needs pagination or categories. Not needed for V1 with 5 cities. |  
