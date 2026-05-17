import { createBrowserRouter } from "react-router"
import { ProtectedRoute } from "./ProtectedRoute"
import { OwnerOnly } from "./OwnerOnly"
import { AppShell } from "@/components/layout/AppShell"
import { LandingPage } from "@/pages/LandingPage"
import { LoginPage } from "@/pages/LoginPage"
import { OnboardingPage } from "@/pages/onboarding/OnboardingPage"
import { NotFoundPage } from "@/pages/NotFoundPage"
import { SettingsPage } from "@/pages/settings/SettingsPage"
import { ProfilePage } from "@/pages/settings/ProfilePage"
import { LocationSettingsPage } from "@/pages/settings/LocationSettingsPage"
import { StaffPage } from "@/pages/settings/StaffPage"
import { ShiftPage } from "@/pages/ShiftPage"
import { HistoryPage } from "@/pages/HistoryPage"
import { ShiftDetailPage } from "@/pages/shift/ShiftDetailPage"
import { TemplateListPage } from "@/pages/settings/TemplateListPage"
import { TemplateEditPage } from "@/pages/settings/TemplateEditPage"
import { SystemTemplateBrowsePage } from "@/pages/settings/SystemTemplateBrowsePage"
import { CredentialsPage } from "@/pages/CredentialsPage"
import { AuditLogPage } from "@/pages/settings/AuditLogPage"
import { AddLocationPage } from "@/pages/settings/AddLocationPage"

export const router = createBrowserRouter([
  // Public routes (no shell)
  { path: "/", element: <LandingPage /> },
  { path: "/login", element: <LoginPage /> },
  { path: "/onboarding", element: <OnboardingPage /> },

  // Protected routes with AppShell (TopBar + BottomNav)
  {
    element: (
      <ProtectedRoute>
        <AppShell />
      </ProtectedRoute>
    ),
    children: [
      { path: "/shift", element: <ShiftPage /> },
      { path: "/history", element: <HistoryPage /> },
      { path: "/history/:shiftId", element: <ShiftDetailPage /> },
      { path: "/credentials", element: <CredentialsPage /> },
      { path: "/settings", element: <SettingsPage /> },
      { path: "/settings/profile", element: <ProfilePage /> },
      { path: "/settings/location", element: <OwnerOnly><LocationSettingsPage /></OwnerOnly> },
      { path: "/settings/staff", element: <OwnerOnly><StaffPage /></OwnerOnly> },
      { path: "/settings/templates", element: <OwnerOnly><TemplateListPage /></OwnerOnly> },
      { path: "/settings/templates/new", element: <OwnerOnly><TemplateEditPage /></OwnerOnly> },
      { path: "/settings/templates/edit/:id", element: <OwnerOnly><TemplateEditPage /></OwnerOnly> },
      { path: "/settings/templates/browse", element: <OwnerOnly><SystemTemplateBrowsePage /></OwnerOnly> },
      { path: "/settings/audit-log", element: <OwnerOnly><AuditLogPage /></OwnerOnly> },
      { path: "/settings/add-location", element: <OwnerOnly><AddLocationPage /></OwnerOnly> },
    ],
  },

  { path: "*", element: <NotFoundPage /> },
])
