▸ Extended thinking (300 chars)  
## Overview

City-specific inspection templates are KitchenBinder's key differentiator. Instead of generic food safety checklists, operators get starter templates built from their city's actual inspection criteria. These templates are manually curated by humans for regulatory accuracy -- no scraping, no AI generation. V1 launches with templates for five cities: Los Angeles, Houston, Austin, Miami, and Portland, plus a set of universal templates based on FDA Food Code for operators in other locations.


## Dependencies

- `02_Database_Schema.md` -- `templates` collection, system template structure
- `05_Onboarding.md` -- Template selection during onboarding
- `08_Template_Engine.md` -- Template seeding process, system vs custom templates


## Template Sourcing

### Source Material

Each city's templates are built from publicly available inspection documents:

| City | Primary Source | Inspection Authority |
|------|---------------|---------------------|
| Los Angeles | LA County Dept of Public Health retail food inspection report | LA County Environmental Health |
| Houston | City of Houston Health Dept food establishment inspection form | Houston Health Dept |
| Austin | Austin Public Health food establishment inspection checklist | Austin Public Health |
| Miami | Miami-Dade County food service inspection report | FL Dept of Business & Professional Regulation + Miami-Dade |
| Portland | Multnomah County Health Dept restaurant inspection criteria | Multnomah County Environmental Health |
| Universal | FDA Food Code 2022, Chapters 2-8 | FDA (federal baseline) |

### Curation Process

For each city, a human reviewer:

1. Obtains the current inspection form or checklist from the city/county health department website
2. Identifies all checkable items on the inspection form
3. Groups items by category (temperature control, sanitation, personal hygiene, facility maintenance, etc.)
4. Translates inspection-language items into plain, actionable task language for shift leads
5. Determines which items map to temperature checks (with ranges), which are yes/no checklists, and which are cleaning tasks
6. Sets appropriate temperature ranges based on FDA Food Code and city-specific variances
7. Marks items as required or optional based on the inspection form's critical vs non-critical classification

This process is manual and takes approximately 2-4 hours per city. The output is a JSON file per city checked into the codebase.


## Template Structure Per City

Each city gets templates organized by kitchen type. Not every kitchen type needs a unique template per city -- many items are universal. The city-specific layer adds or modifies items based on local requirements.

### Template Matrix

| City | Food Truck | Ghost Kitchen | Commissary | Small Kitchen |
|------|:----------:|:-------------:|:----------:|:-------------:|
| LA | Yes | Yes | Yes | Yes |
| Houston | Yes | Shared | Shared | Shared |
| Austin | Yes | Shared | Shared | Shared |
| Miami | Yes | Shared | Shared | Shared |
| Portland | Yes | Shared | Shared | Shared |
| Universal | Yes | Yes | Yes | Yes |

"Shared" means ghost kitchen, commissary, and small kitchen use the same template for that city (the inspection criteria don't differ meaningfully between fixed-location types in most cities). Food trucks always get a separate template because mobile vending has unique requirements (generator safety, water tank checks, commissary agreement verification).

This gives approximately 15-20 system templates total at launch.


## Common Template Items

These items appear across nearly all city templates. Listed here as a reference to avoid repetition in per-city specs.

### Temperature Checks (type: `temperature`)

| Item | Min (°F) | Max (°F) | Required |
|------|----------|----------|:--------:|
| Walk-in cooler | 33 | 40 | Yes |
| Walk-in freezer | -10 | 0 | Yes |
| Prep station surface (if cold holding) | 33 | 41 | Yes |
| Hot holding food temperature | 135 | -- | Yes |
| Dishwasher final rinse | 180 | -- | Yes (if applicable) |

Temperature ranges follow FDA Food Code defaults. City-specific variances override these where applicable (noted in per-city sections).

### Sanitation Checks (type: `checklist`)

- Handwashing stations stocked and accessible
- Sanitizer solution at correct concentration
- No bare-hand contact with ready-to-eat food
- Food contact surfaces clean and sanitized
- Employee illness policy reviewed with staff

### Cleaning Tasks (type: `cleaning`)

- Clean and sanitize all prep surfaces
- Clean floor drains
- Wipe down equipment exteriors
- Empty and clean trash receptacles
- Clean restroom (if applicable)


## City-Specific Items

Items that differ from the universal baseline or are unique to a city.

### Los Angeles

- Grease trap maintenance log check (LA County specific)
- Verified food handler cards for all staff on premises (California requires all food handlers to have cards, not just managers)
- Cooling log: foods cooled from 135°F to 70°F within 2 hours, and from 70°F to 41°F within an additional 4 hours (CA enforcement emphasis)

### Houston

- Certified Food Manager must be on-site during all hours of operation (Houston specific)
- Mobile food unit: valid commissary agreement on file
- Pest control log reviewed (Harris County emphasis)

### Austin

- Mobile food unit: current fire suppression system inspection tag
- Water heater temperature check at 120°F minimum
- Travis County specific: allergen awareness signage posted

### Miami

- Hurricane preparedness plan on file (Florida specific for food establishments)
- Backflow prevention device tested annually (Miami-Dade emphasis)
- Mobile food unit: current fire extinguisher inspection (within 12 months)

### Portland

- Food allergen awareness training documented (Multnomah County emphasis)
- Grease recycling compliance check
- Mobile food unit: propane system inspection current


## Food Truck-Specific Items

These appear on all food truck templates regardless of city:

- Fresh water tank level check
- Wastewater tank capacity check (not full)
- Generator operational check (if applicable)
- Commissary agreement on file and current
- Vehicle cleanliness exterior check
- Propane/gas connections secure (visual inspection)
- Service window and screens clean and intact


## Template JSON Format

System templates are defined in JSON files in the codebase and seeded to Firestore via a deployment script (see `08_Template_Engine.md`).

```
File: templates/system/la_food_truck.json
```

Each JSON file contains:

| Field | Value |
|-------|-------|
| `templateCode` | Stable identifier, e.g., `la_food_truck_morning`. Used for idempotent seeding. |
| `name` | Display name, e.g., "Morning Prep -- LA County" |
| `cityCode` | `la`, `houston`, `austin`, `miami`, `portland`, or null for universal |
| `kitchenType` | `food_truck`, `ghost_kitchen`, `commissary`, `small_kitchen`, or null for universal |
| `items` | Array of template item objects (see `02_Database_Schema.md` for item shape) |

### Seeding Script Behavior

1. Read all JSON files from the `templates/system/` directory
2. For each file, check if a `templates` document with matching `templateCode` exists
3. If exists: update the document (items, name) but preserve the same document ID
4. If not exists: create a new document with `source: system`, `locationId: null`, `isActive: true`
5. Log results: created N, updated N, unchanged N

The script runs as part of the deployment pipeline. It is idempotent and safe to run repeatedly.


## Template Maintenance

### Update Cadence

City inspection criteria change infrequently (typically annually or less). Template review schedule:

- **Annual review**: check each city's health department website for updated inspection forms in January
- **Reactive updates**: if a user reports that a city's requirements have changed, investigate and update promptly
- **Versioning**: system templates in the codebase are version-controlled via git. Each update is a commit with a description of what changed and why.

### Update Propagation

Updated system templates do NOT automatically propagate to existing custom copies. When a system template is updated:

1. The seeded Firestore document updates (new users get the updated version)
2. Existing users who copied the old version keep their copy unchanged
3. Post-MVP: notify affected users that an updated version is available (see `18_Future_Features.md`)

This is intentional. Owners may have customized their copies. Overwriting their changes without consent would be destructive.


## Universal Templates

For users who select "Other / I'll customize later" during onboarding, or for cities not yet covered:

| Template | Kitchen Type | Items |
|----------|-------------|-------|
| Daily Food Safety Checklist | Universal (null) | ~15 items covering FDA Food Code essentials |
| Food Truck Daily Checklist | `food_truck` | ~18 items (universal food safety + truck-specific) |
| Opening Checklist | Universal (null) | ~10 items for shift start |
| Closing Checklist | Universal (null) | ~8 items for shift end |

These are intentionally generic and serve as a starting point for customization.


## Gaps & Assumptions

| Item | Detail |
|------|--------|
| **Regulatory accuracy** | Templates are based on publicly available inspection forms, not legal advice. A disclaimer should appear somewhere in the app (Settings or onboarding) stating that templates are guidance, not legal compliance guarantees. Exact wording TBD. |
| **Template staleness** | No automated monitoring for when cities update their inspection criteria. Relies on manual annual review and user reports. Acceptable for V1 with 5 cities. |
| **Language** | All templates are in English. Spanish-language templates would significantly expand addressable market for food truck operators. Deferred to post-MVP. |
| **City expansion process** | Adding a new city requires: researching the local inspection form, creating the JSON file, running the seeding script, and updating the city list in onboarding (see `05_Onboarding.md`). Estimated 3-5 hours per city including QA. |
| **Template item count** | Estimated 10-20 items per template. If a city's inspection form has 50+ checkable items, the template should focus on the most critical and commonly failed items rather than exhaustively listing everything. |
| **Cross-jurisdiction operators** | A food truck that operates in multiple cities within the same metro area (e.g., LA city vs LA county) may face slightly different requirements. V1 does not handle this -- the owner picks one city and customizes from there. |  
