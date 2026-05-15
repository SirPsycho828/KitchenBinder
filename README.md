<div align="center">

# KitchenBinder

**Mobile-first compliance workspace for food trucks, ghost kitchens, and small commercial kitchens**

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-11-FFCA28?logo=firebase&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)

</div>

---

## Overview

KitchenBinder replaces scattered paper temperature logs, cleaning checklists, staff certificates, and supplier documents with a single daily operating record. Shift leads open a shift, complete checklist items with timestamped photo evidence, close the shift -- and those records accumulate into an inspector-ready binder the owner can export as a PDF at any time.

## Features

<table>
<tr>
<td width="50%">

**Shift Management**
Open/close shifts, complete checklists with temperature readings, cleaning tasks, and photo evidence

</td>
<td width="50%">

**Credential Tracking**
Track food handler permits, ServSafe certs, and business licenses with expiration alerts via SMS

</td>
</tr>
<tr>
<td width="50%">

**PDF Binder Export**
Generate inspector-ready compliance binders covering any date range with embedded photos

</td>
<td width="50%">

**Offline-First**
Full functionality without connectivity -- Firestore offline persistence syncs when connection returns

</td>
</tr>
<tr>
<td width="50%">

**Phone Auth**
SMS-based authentication with no passwords to remember -- built for kitchen environments

</td>
<td width="50%">

**City Templates**
Curated inspection checklists for LA, Houston, Austin, Miami, and Portland

</td>
</tr>
</table>

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19 + Vite + TypeScript (PWA) |
| Styling | Tailwind CSS 4 + shadcn/ui |
| Database | Cloud Firestore (offline persistence) |
| Auth | Firebase Auth (Phone/SMS) |
| Storage | Firebase Cloud Storage |
| Backend | Firebase Cloud Functions |
| Hosting | Firebase Hosting |

## Project Structure

```
src/
  main.tsx                      # App entry point
  App.tsx                       # Router + AuthProvider
  index.css                     # Tailwind theme + design tokens
  lib/
    firebase.ts                 # Firebase initialization
    utils.ts                    # shadcn cn() utility
  types/
    index.ts                    # All Firestore document types
  contexts/
    AuthContext.tsx              # Auth state + phone verification
  hooks/
    useAuth.ts                  # Auth context hook
  services/
    users.ts                    # User CRUD
    locations.ts                # Location CRUD
    shifts.ts                   # Shift open/close/history
    logEntries.ts               # Checklist item CRUD + realtime
    templates.ts                # Template CRUD
    credentials.ts              # Credential CRUD
    overrides.ts                # Override create/query (immutable)
    staffInvites.ts             # Invite create/claim/query
  components/
    layout/
      AppShell.tsx              # Full-screen layout wrapper
      TopBar.tsx                # 48px header bar
      BottomNav.tsx             # Role-based bottom navigation
      ContentArea.tsx           # Scrollable content container
    ui/                         # shadcn/ui components
    StatusBadge.tsx             # Status pill badges
    OfflineBanner.tsx           # Connectivity indicator
  pages/
    LoginPage.tsx               # Phone auth login flow
    NotFoundPage.tsx            # 404 page
  router/
    index.tsx                   # Route definitions
    ProtectedRoute.tsx          # Auth + role guard
firebase/
  firestore.rules               # Firestore security rules
  storage.rules                 # Cloud Storage security rules
```

## Getting Started

### Prerequisites

- Node.js 22+
- pnpm 10+
- A Firebase project with Phone Auth and Firestore enabled

### Install

```bash
pnpm install
```

### Environment Setup

Copy `.env.local` and fill in your Firebase project config:

```
VITE_FIREBASE_API_KEY=your-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
VITE_FIREBASE_APP_ID=your-app-id
```

### Development

```bash
pnpm dev
```

### Build

```bash
pnpm build
```

### Deploy Security Rules

```bash
firebase deploy --only firestore:rules,storage
```

## Roles

| Role | Access |
|------|--------|
| **Owner** | Full access -- templates, staff, credentials, settings, PDF export |
| **Staff** | Shift logging, own credentials, own shift history |

## Launch Cities (V1)

Curated inspection templates for: **Los Angeles**, **Houston**, **Austin**, **Miami**, **Portland**
