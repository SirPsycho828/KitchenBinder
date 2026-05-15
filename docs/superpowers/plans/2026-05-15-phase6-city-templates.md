# Phase 6: City Inspection Templates — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Create city-specific inspection template content for 5 cities plus universal templates, and a seeding script to load them into Firestore.

**Architecture:** Template content is stored as JSON files in `templates/system/` (one file per city, containing an array of template definitions). A Node.js seed script in the `functions/` directory reads these JSON files and writes them to the Firestore `templates` collection as system templates. The existing `SystemTemplateBrowsePage` and `getSystemTemplatesForOnboarding` service already query and display system templates — no UI changes needed.

**Tech Stack:** JSON data files, firebase-admin (already in functions/), TypeScript seed script

---

### Task 1: Universal template data

**Files:**
- Create: `templates/system/universal.json`

**Why:** Universal templates serve users in cities not yet covered and provide opening/closing checklists for all users. These templates have `cityCode: null` so they appear as fallbacks.

- [ ] **Step 1:** Create the `templates/system/` directory and `universal.json`:

```json
[
  {
    "templateCode": "universal_daily",
    "name": "Daily Food Safety Checklist",
    "cityCode": null,
    "kitchenTypes": ["ghost_kitchen", "commissary", "small_kitchen"],
    "items": [
      { "label": "Walk-in cooler temperature", "type": "temperature", "required": true, "unit": "F", "minValue": 33, "maxValue": 40 },
      { "label": "Walk-in freezer temperature", "type": "temperature", "required": true, "unit": "F", "minValue": -10, "maxValue": 0 },
      { "label": "Hot holding food temperature", "type": "temperature", "required": true, "unit": "F", "minValue": 135, "maxValue": null },
      { "label": "Prep station surface temperature", "type": "temperature", "required": true, "unit": "F", "minValue": 33, "maxValue": 41 },
      { "label": "Dishwasher final rinse temperature", "type": "temperature", "required": false, "unit": "F", "minValue": 180, "maxValue": null },
      { "label": "Handwashing stations stocked and accessible", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Sanitizer solution at correct concentration", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "No bare-hand contact with ready-to-eat food", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Food contact surfaces clean and sanitized", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Employee illness policy reviewed with staff", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Clean and sanitize all prep surfaces", "type": "cleaning", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Clean floor drains", "type": "cleaning", "required": false, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Wipe down equipment exteriors", "type": "cleaning", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Empty and clean trash receptacles", "type": "cleaning", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Clean restroom if applicable", "type": "cleaning", "required": false, "unit": null, "minValue": null, "maxValue": null }
    ]
  },
  {
    "templateCode": "universal_food_truck",
    "name": "Food Truck Daily Checklist",
    "cityCode": null,
    "kitchenTypes": ["food_truck"],
    "items": [
      { "label": "Walk-in cooler temperature", "type": "temperature", "required": true, "unit": "F", "minValue": 33, "maxValue": 40 },
      { "label": "Hot holding food temperature", "type": "temperature", "required": true, "unit": "F", "minValue": 135, "maxValue": null },
      { "label": "Prep station surface temperature", "type": "temperature", "required": true, "unit": "F", "minValue": 33, "maxValue": 41 },
      { "label": "Handwashing stations stocked and accessible", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Sanitizer solution at correct concentration", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "No bare-hand contact with ready-to-eat food", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Food contact surfaces clean and sanitized", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Employee illness policy reviewed with staff", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Fresh water tank level check", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Wastewater tank capacity check (not full)", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Generator operational check", "type": "checklist", "required": false, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Commissary agreement on file and current", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Vehicle cleanliness exterior check", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Propane/gas connections secure", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Service window and screens clean and intact", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Clean and sanitize all prep surfaces", "type": "cleaning", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Wipe down equipment exteriors", "type": "cleaning", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Empty and clean trash receptacles", "type": "cleaning", "required": true, "unit": null, "minValue": null, "maxValue": null }
    ]
  },
  {
    "templateCode": "universal_opening",
    "name": "Opening Checklist",
    "cityCode": null,
    "kitchenTypes": ["food_truck", "ghost_kitchen", "commissary", "small_kitchen"],
    "items": [
      { "label": "Check equipment temperatures", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Verify hot water at handwashing stations", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Set up sanitizer buckets", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Check food storage dates", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Inspect delivery items received today", "type": "checklist", "required": false, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Review staff schedule and certifications", "type": "checklist", "required": false, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Verify first aid kit stocked", "type": "checklist", "required": false, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Turn on ventilation and exhaust fans", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Check pest traps", "type": "checklist", "required": false, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Unlock emergency exits", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null }
    ]
  },
  {
    "templateCode": "universal_closing",
    "name": "Closing Checklist",
    "cityCode": null,
    "kitchenTypes": ["food_truck", "ghost_kitchen", "commissary", "small_kitchen"],
    "items": [
      { "label": "Store and label all prepped food", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Clean and sanitize all surfaces", "type": "cleaning", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Sweep and mop floors", "type": "cleaning", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Final cooler temperature reading", "type": "temperature", "required": true, "unit": "F", "minValue": 33, "maxValue": 40 },
      { "label": "Empty grease traps", "type": "cleaning", "required": false, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Secure all doors and windows", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Turn off non-essential equipment", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Complete closing paperwork", "type": "checklist", "required": false, "unit": null, "minValue": null, "maxValue": null }
    ]
  }
]
```

- [ ] **Step 2:** Verify JSON is valid (no syntax errors), commit: `content: add universal system template data`

**Acceptance:** JSON file exists with 4 template definitions (daily, food truck daily, opening, closing).

---

### Task 2: City-specific template data (LA and Houston)

**Files:**
- Create: `templates/system/la.json`
- Create: `templates/system/houston.json`

**Why:** LA and Houston are the first two city-specific templates. LA is unique because all 4 kitchen types get distinct templates (per PRD). Houston uses shared templates for non-truck types.

- [ ] **Step 1:** Create `templates/system/la.json`:

```json
[
  {
    "templateCode": "la_food_truck",
    "name": "Daily Shift — LA County (Food Truck)",
    "cityCode": "la",
    "kitchenTypes": ["food_truck"],
    "items": [
      { "label": "Walk-in cooler temperature", "type": "temperature", "required": true, "unit": "F", "minValue": 33, "maxValue": 40 },
      { "label": "Hot holding food temperature", "type": "temperature", "required": true, "unit": "F", "minValue": 135, "maxValue": null },
      { "label": "Prep station surface temperature", "type": "temperature", "required": true, "unit": "F", "minValue": 33, "maxValue": 41 },
      { "label": "Handwashing stations stocked and accessible", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Sanitizer solution at correct concentration", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "No bare-hand contact with ready-to-eat food", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Food contact surfaces clean and sanitized", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Employee illness policy reviewed with staff", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "All staff food handler cards verified", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Grease trap maintenance log check", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Cooling log: 135°F to 70°F within 2 hrs, 70°F to 41°F within 4 hrs", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Fresh water tank level check", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Wastewater tank capacity check (not full)", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Generator operational check", "type": "checklist", "required": false, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Commissary agreement on file and current", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Vehicle cleanliness exterior check", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Propane/gas connections secure", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Service window and screens clean and intact", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Clean and sanitize all prep surfaces", "type": "cleaning", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Wipe down equipment exteriors", "type": "cleaning", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Empty and clean trash receptacles", "type": "cleaning", "required": true, "unit": null, "minValue": null, "maxValue": null }
    ]
  },
  {
    "templateCode": "la_fixed",
    "name": "Daily Shift — LA County",
    "cityCode": "la",
    "kitchenTypes": ["ghost_kitchen", "commissary", "small_kitchen"],
    "items": [
      { "label": "Walk-in cooler temperature", "type": "temperature", "required": true, "unit": "F", "minValue": 33, "maxValue": 40 },
      { "label": "Walk-in freezer temperature", "type": "temperature", "required": true, "unit": "F", "minValue": -10, "maxValue": 0 },
      { "label": "Hot holding food temperature", "type": "temperature", "required": true, "unit": "F", "minValue": 135, "maxValue": null },
      { "label": "Prep station surface temperature", "type": "temperature", "required": true, "unit": "F", "minValue": 33, "maxValue": 41 },
      { "label": "Dishwasher final rinse temperature", "type": "temperature", "required": false, "unit": "F", "minValue": 180, "maxValue": null },
      { "label": "Handwashing stations stocked and accessible", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Sanitizer solution at correct concentration", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "No bare-hand contact with ready-to-eat food", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Food contact surfaces clean and sanitized", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Employee illness policy reviewed with staff", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "All staff food handler cards verified", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Grease trap maintenance log check", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Cooling log: 135°F to 70°F within 2 hrs, 70°F to 41°F within 4 hrs", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Clean and sanitize all prep surfaces", "type": "cleaning", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Clean floor drains", "type": "cleaning", "required": false, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Wipe down equipment exteriors", "type": "cleaning", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Empty and clean trash receptacles", "type": "cleaning", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Clean restroom if applicable", "type": "cleaning", "required": false, "unit": null, "minValue": null, "maxValue": null }
    ]
  }
]
```

- [ ] **Step 2:** Create `templates/system/houston.json`:

```json
[
  {
    "templateCode": "houston_food_truck",
    "name": "Daily Shift — Houston (Food Truck)",
    "cityCode": "houston",
    "kitchenTypes": ["food_truck"],
    "items": [
      { "label": "Walk-in cooler temperature", "type": "temperature", "required": true, "unit": "F", "minValue": 33, "maxValue": 40 },
      { "label": "Hot holding food temperature", "type": "temperature", "required": true, "unit": "F", "minValue": 135, "maxValue": null },
      { "label": "Prep station surface temperature", "type": "temperature", "required": true, "unit": "F", "minValue": 33, "maxValue": 41 },
      { "label": "Handwashing stations stocked and accessible", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Sanitizer solution at correct concentration", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "No bare-hand contact with ready-to-eat food", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Food contact surfaces clean and sanitized", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Employee illness policy reviewed with staff", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Certified Food Manager on-site during operation", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Pest control log reviewed", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Valid commissary agreement on file", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Fresh water tank level check", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Wastewater tank capacity check (not full)", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Generator operational check", "type": "checklist", "required": false, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Vehicle cleanliness exterior check", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Propane/gas connections secure", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Service window and screens clean and intact", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Clean and sanitize all prep surfaces", "type": "cleaning", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Wipe down equipment exteriors", "type": "cleaning", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Empty and clean trash receptacles", "type": "cleaning", "required": true, "unit": null, "minValue": null, "maxValue": null }
    ]
  },
  {
    "templateCode": "houston_fixed",
    "name": "Daily Shift — Houston",
    "cityCode": "houston",
    "kitchenTypes": ["ghost_kitchen", "commissary", "small_kitchen"],
    "items": [
      { "label": "Walk-in cooler temperature", "type": "temperature", "required": true, "unit": "F", "minValue": 33, "maxValue": 40 },
      { "label": "Walk-in freezer temperature", "type": "temperature", "required": true, "unit": "F", "minValue": -10, "maxValue": 0 },
      { "label": "Hot holding food temperature", "type": "temperature", "required": true, "unit": "F", "minValue": 135, "maxValue": null },
      { "label": "Prep station surface temperature", "type": "temperature", "required": true, "unit": "F", "minValue": 33, "maxValue": 41 },
      { "label": "Dishwasher final rinse temperature", "type": "temperature", "required": false, "unit": "F", "minValue": 180, "maxValue": null },
      { "label": "Handwashing stations stocked and accessible", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Sanitizer solution at correct concentration", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "No bare-hand contact with ready-to-eat food", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Food contact surfaces clean and sanitized", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Employee illness policy reviewed with staff", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Certified Food Manager on-site during operation", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Pest control log reviewed", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Clean and sanitize all prep surfaces", "type": "cleaning", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Clean floor drains", "type": "cleaning", "required": false, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Wipe down equipment exteriors", "type": "cleaning", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Empty and clean trash receptacles", "type": "cleaning", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Clean restroom if applicable", "type": "cleaning", "required": false, "unit": null, "minValue": null, "maxValue": null }
    ]
  }
]
```

- [ ] **Step 3:** Commit: `content: add LA and Houston system template data`

**Acceptance:** JSON files exist with correct city-specific items per PRD.

---

### Task 3: City-specific template data (Austin, Miami, Portland)

**Files:**
- Create: `templates/system/austin.json`
- Create: `templates/system/miami.json`
- Create: `templates/system/portland.json`

- [ ] **Step 1:** Create `templates/system/austin.json`:

```json
[
  {
    "templateCode": "austin_food_truck",
    "name": "Daily Shift — Austin (Food Truck)",
    "cityCode": "austin",
    "kitchenTypes": ["food_truck"],
    "items": [
      { "label": "Walk-in cooler temperature", "type": "temperature", "required": true, "unit": "F", "minValue": 33, "maxValue": 40 },
      { "label": "Hot holding food temperature", "type": "temperature", "required": true, "unit": "F", "minValue": 135, "maxValue": null },
      { "label": "Prep station surface temperature", "type": "temperature", "required": true, "unit": "F", "minValue": 33, "maxValue": 41 },
      { "label": "Handwashing stations stocked and accessible", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Sanitizer solution at correct concentration", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "No bare-hand contact with ready-to-eat food", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Food contact surfaces clean and sanitized", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Employee illness policy reviewed with staff", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Fire suppression system inspection tag current", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Water heater temperature", "type": "temperature", "required": true, "unit": "F", "minValue": 120, "maxValue": null },
      { "label": "Allergen awareness signage posted", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Fresh water tank level check", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Wastewater tank capacity check (not full)", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Generator operational check", "type": "checklist", "required": false, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Commissary agreement on file and current", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Vehicle cleanliness exterior check", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Propane/gas connections secure", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Service window and screens clean and intact", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Clean and sanitize all prep surfaces", "type": "cleaning", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Wipe down equipment exteriors", "type": "cleaning", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Empty and clean trash receptacles", "type": "cleaning", "required": true, "unit": null, "minValue": null, "maxValue": null }
    ]
  },
  {
    "templateCode": "austin_fixed",
    "name": "Daily Shift — Austin",
    "cityCode": "austin",
    "kitchenTypes": ["ghost_kitchen", "commissary", "small_kitchen"],
    "items": [
      { "label": "Walk-in cooler temperature", "type": "temperature", "required": true, "unit": "F", "minValue": 33, "maxValue": 40 },
      { "label": "Walk-in freezer temperature", "type": "temperature", "required": true, "unit": "F", "minValue": -10, "maxValue": 0 },
      { "label": "Hot holding food temperature", "type": "temperature", "required": true, "unit": "F", "minValue": 135, "maxValue": null },
      { "label": "Prep station surface temperature", "type": "temperature", "required": true, "unit": "F", "minValue": 33, "maxValue": 41 },
      { "label": "Dishwasher final rinse temperature", "type": "temperature", "required": false, "unit": "F", "minValue": 180, "maxValue": null },
      { "label": "Water heater temperature", "type": "temperature", "required": true, "unit": "F", "minValue": 120, "maxValue": null },
      { "label": "Handwashing stations stocked and accessible", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Sanitizer solution at correct concentration", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "No bare-hand contact with ready-to-eat food", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Food contact surfaces clean and sanitized", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Employee illness policy reviewed with staff", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Allergen awareness signage posted", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Clean and sanitize all prep surfaces", "type": "cleaning", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Clean floor drains", "type": "cleaning", "required": false, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Wipe down equipment exteriors", "type": "cleaning", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Empty and clean trash receptacles", "type": "cleaning", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Clean restroom if applicable", "type": "cleaning", "required": false, "unit": null, "minValue": null, "maxValue": null }
    ]
  }
]
```

- [ ] **Step 2:** Create `templates/system/miami.json`:

```json
[
  {
    "templateCode": "miami_food_truck",
    "name": "Daily Shift — Miami-Dade (Food Truck)",
    "cityCode": "miami",
    "kitchenTypes": ["food_truck"],
    "items": [
      { "label": "Walk-in cooler temperature", "type": "temperature", "required": true, "unit": "F", "minValue": 33, "maxValue": 40 },
      { "label": "Hot holding food temperature", "type": "temperature", "required": true, "unit": "F", "minValue": 135, "maxValue": null },
      { "label": "Prep station surface temperature", "type": "temperature", "required": true, "unit": "F", "minValue": 33, "maxValue": 41 },
      { "label": "Handwashing stations stocked and accessible", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Sanitizer solution at correct concentration", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "No bare-hand contact with ready-to-eat food", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Food contact surfaces clean and sanitized", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Employee illness policy reviewed with staff", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Hurricane preparedness plan on file", "type": "checklist", "required": false, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Fire extinguisher inspection current (within 12 months)", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Fresh water tank level check", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Wastewater tank capacity check (not full)", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Generator operational check", "type": "checklist", "required": false, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Commissary agreement on file and current", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Vehicle cleanliness exterior check", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Propane/gas connections secure", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Service window and screens clean and intact", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Clean and sanitize all prep surfaces", "type": "cleaning", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Wipe down equipment exteriors", "type": "cleaning", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Empty and clean trash receptacles", "type": "cleaning", "required": true, "unit": null, "minValue": null, "maxValue": null }
    ]
  },
  {
    "templateCode": "miami_fixed",
    "name": "Daily Shift — Miami-Dade",
    "cityCode": "miami",
    "kitchenTypes": ["ghost_kitchen", "commissary", "small_kitchen"],
    "items": [
      { "label": "Walk-in cooler temperature", "type": "temperature", "required": true, "unit": "F", "minValue": 33, "maxValue": 40 },
      { "label": "Walk-in freezer temperature", "type": "temperature", "required": true, "unit": "F", "minValue": -10, "maxValue": 0 },
      { "label": "Hot holding food temperature", "type": "temperature", "required": true, "unit": "F", "minValue": 135, "maxValue": null },
      { "label": "Prep station surface temperature", "type": "temperature", "required": true, "unit": "F", "minValue": 33, "maxValue": 41 },
      { "label": "Dishwasher final rinse temperature", "type": "temperature", "required": false, "unit": "F", "minValue": 180, "maxValue": null },
      { "label": "Handwashing stations stocked and accessible", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Sanitizer solution at correct concentration", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "No bare-hand contact with ready-to-eat food", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Food contact surfaces clean and sanitized", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Employee illness policy reviewed with staff", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Hurricane preparedness plan on file", "type": "checklist", "required": false, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Backflow prevention device inspection current", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Clean and sanitize all prep surfaces", "type": "cleaning", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Clean floor drains", "type": "cleaning", "required": false, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Wipe down equipment exteriors", "type": "cleaning", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Empty and clean trash receptacles", "type": "cleaning", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Clean restroom if applicable", "type": "cleaning", "required": false, "unit": null, "minValue": null, "maxValue": null }
    ]
  }
]
```

- [ ] **Step 3:** Create `templates/system/portland.json`:

```json
[
  {
    "templateCode": "portland_food_truck",
    "name": "Daily Shift — Portland (Food Truck)",
    "cityCode": "portland",
    "kitchenTypes": ["food_truck"],
    "items": [
      { "label": "Walk-in cooler temperature", "type": "temperature", "required": true, "unit": "F", "minValue": 33, "maxValue": 40 },
      { "label": "Hot holding food temperature", "type": "temperature", "required": true, "unit": "F", "minValue": 135, "maxValue": null },
      { "label": "Prep station surface temperature", "type": "temperature", "required": true, "unit": "F", "minValue": 33, "maxValue": 41 },
      { "label": "Handwashing stations stocked and accessible", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Sanitizer solution at correct concentration", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "No bare-hand contact with ready-to-eat food", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Food contact surfaces clean and sanitized", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Employee illness policy reviewed with staff", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Food allergen awareness training documented", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Propane system inspection current", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Fresh water tank level check", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Wastewater tank capacity check (not full)", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Generator operational check", "type": "checklist", "required": false, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Commissary agreement on file and current", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Vehicle cleanliness exterior check", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Propane/gas connections secure", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Service window and screens clean and intact", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Clean and sanitize all prep surfaces", "type": "cleaning", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Wipe down equipment exteriors", "type": "cleaning", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Empty and clean trash receptacles", "type": "cleaning", "required": true, "unit": null, "minValue": null, "maxValue": null }
    ]
  },
  {
    "templateCode": "portland_fixed",
    "name": "Daily Shift — Portland",
    "cityCode": "portland",
    "kitchenTypes": ["ghost_kitchen", "commissary", "small_kitchen"],
    "items": [
      { "label": "Walk-in cooler temperature", "type": "temperature", "required": true, "unit": "F", "minValue": 33, "maxValue": 40 },
      { "label": "Walk-in freezer temperature", "type": "temperature", "required": true, "unit": "F", "minValue": -10, "maxValue": 0 },
      { "label": "Hot holding food temperature", "type": "temperature", "required": true, "unit": "F", "minValue": 135, "maxValue": null },
      { "label": "Prep station surface temperature", "type": "temperature", "required": true, "unit": "F", "minValue": 33, "maxValue": 41 },
      { "label": "Dishwasher final rinse temperature", "type": "temperature", "required": false, "unit": "F", "minValue": 180, "maxValue": null },
      { "label": "Handwashing stations stocked and accessible", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Sanitizer solution at correct concentration", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "No bare-hand contact with ready-to-eat food", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Food contact surfaces clean and sanitized", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Employee illness policy reviewed with staff", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Food allergen awareness training documented", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Grease recycling compliance check", "type": "checklist", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Clean and sanitize all prep surfaces", "type": "cleaning", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Clean floor drains", "type": "cleaning", "required": false, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Wipe down equipment exteriors", "type": "cleaning", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Empty and clean trash receptacles", "type": "cleaning", "required": true, "unit": null, "minValue": null, "maxValue": null },
      { "label": "Clean restroom if applicable", "type": "cleaning", "required": false, "unit": null, "minValue": null, "maxValue": null }
    ]
  }
]
```

- [ ] **Step 4:** Commit: `content: add Austin, Miami, and Portland system template data`

**Acceptance:** All 6 JSON files exist in `templates/system/` (universal + 5 cities), each with valid JSON.

---

### Task 4: Seed script

**Files:**
- Create: `functions/src/seed.ts`
- Modify: `functions/package.json` (add seed script)

**Why:** Need a script to read the JSON template data and write it to Firestore as system templates. Uses firebase-admin (already installed in functions/). Must be idempotent — safe to run multiple times.

- [ ] **Step 1:** Create `functions/src/seed.ts`:

```ts
import * as admin from "firebase-admin"
import * as fs from "fs"
import * as path from "path"

// Initialize with Application Default Credentials
admin.initializeApp({ projectId: "kitchenbinder" })
const db = admin.firestore()

interface TemplateItem {
  label: string
  type: "checklist" | "temperature" | "cleaning"
  required: boolean
  unit: "F" | "C" | null
  minValue: number | null
  maxValue: number | null
}

interface TemplateDefinition {
  templateCode: string
  name: string
  cityCode: string | null
  kitchenTypes: string[]
  items: TemplateItem[]
}

async function seed() {
  const templatesDir = path.resolve(__dirname, "../../templates/system")
  const files = fs.readdirSync(templatesDir).filter((f) => f.endsWith(".json"))

  let created = 0
  let updated = 0
  let unchanged = 0

  for (const file of files) {
    const raw = fs.readFileSync(path.join(templatesDir, file), "utf-8")
    const definitions: TemplateDefinition[] = JSON.parse(raw)

    for (const def of definitions) {
      for (const kitchenType of def.kitchenTypes) {
        // Stable document ID for idempotent seeding
        const docId = `system_${def.templateCode}_${kitchenType}`

        // Add sortOrder to each item based on array position
        const items = def.items.map((item, i) => ({
          ...item,
          sortOrder: i,
        }))

        const docRef = db.collection("templates").doc(docId)
        const existing = await docRef.get()

        const data = {
          locationId: null,
          name: def.name,
          source: "system" as const,
          kitchenType,
          cityCode: def.cityCode,
          items,
          isActive: true,
        }

        if (!existing.exists) {
          await docRef.set({
            ...data,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
          })
          created++
          console.log(`  Created: ${docId}`)
        } else {
          // Check if content changed
          const existingData = existing.data()!
          const existingItems = JSON.stringify(existingData.items)
          const newItems = JSON.stringify(items)

          if (
            existingData.name !== data.name ||
            existingItems !== newItems ||
            existingData.cityCode !== data.cityCode
          ) {
            await docRef.update({
              name: data.name,
              items: data.items,
              cityCode: data.cityCode,
              updatedAt: admin.firestore.FieldValue.serverTimestamp(),
            })
            updated++
            console.log(`  Updated: ${docId}`)
          } else {
            unchanged++
          }
        }
      }
    }
  }

  console.log(`\nSeed complete: ${created} created, ${updated} updated, ${unchanged} unchanged`)
  process.exit(0)
}

seed().catch((err) => {
  console.error("Seed failed:", err)
  process.exit(1)
})
```

- [ ] **Step 2:** Add seed script to `functions/package.json`. Add to the `"scripts"` section:

```json
"seed": "tsc && node lib/seed.js"
```

- [ ] **Step 3:** Update `functions/tsconfig.json` to allow `resolveJsonModule` (already set to `true` — just verify). Also verify the seed script compiles: `cd functions && npm run build`

- [ ] **Step 4:** Commit: `content: add template seed script`

**Acceptance:** Build passes. Seed script compiles to `functions/lib/seed.js`.

---

### Task 5: Run seed and verify

**Files:**
- No file changes (runtime task)

**Why:** Actually execute the seed script against the live Firestore database and verify the templates are queryable.

- [ ] **Step 1:** Ensure Application Default Credentials are set for the `steve.petusky@gmail.com` account:

```bash
gcloud auth application-default login
```

If already configured, skip this step. The script uses ADC via `admin.initializeApp({ projectId: "kitchenbinder" })`.

- [ ] **Step 2:** Run the seed script:

```bash
cd functions && npm run seed
```

Expected output: `Seed complete: N created, 0 updated, 0 unchanged` where N is the total number of Firestore documents created. Expected count: approximately 28 documents (6 JSON files × 2 template definitions each × ~2-4 kitchen types each).

- [ ] **Step 3:** Run the seed again to verify idempotency:

```bash
cd functions && npm run seed
```

Expected output: `Seed complete: 0 created, 0 updated, N unchanged`

- [ ] **Step 4:** Verify both client and functions build:

```bash
pnpm run build
cd functions && npm run build
```

- [ ] **Step 5:** Commit plan doc: `docs: add Phase 6 city templates plan`

**Acceptance:** Templates exist in Firestore. Re-running seed makes no changes. Both builds pass.
