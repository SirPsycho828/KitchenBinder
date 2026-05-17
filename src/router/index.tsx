import { createBrowserRouter } from "react-router"
import { ProtectedRoute } from "./ProtectedRoute"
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
  {
    path: "/login",
    element: <LoginPage />,
  },
  {
    path: "/",
    element: <LandingPage />,
  },
  {
    path: "/shift",
    element: (
      <ProtectedRoute>
        <ShiftPage />
      </ProtectedRoute>
    ),
  },
  {
    path: "/history",
    element: (
      <ProtectedRoute>
        <HistoryPage />
      </ProtectedRoute>
    ),
  },
  {
    path: "/history/:shiftId",
    element: (
      <ProtectedRoute>
        <ShiftDetailPage />
      </ProtectedRoute>
    ),
  },
  {
    path: "/credentials",
    element: (
      <ProtectedRoute>
        <CredentialsPage />
      </ProtectedRoute>
    ),
  },
  {
    path: "/settings",
    element: (
      <ProtectedRoute>
        <SettingsPage />
      </ProtectedRoute>
    ),
  },
  {
    path: "/settings/profile",
    element: (
      <ProtectedRoute>
        <ProfilePage />
      </ProtectedRoute>
    ),
  },
  {
    path: "/settings/location",
    element: (
      <ProtectedRoute requiredRole="owner">
        <LocationSettingsPage />
      </ProtectedRoute>
    ),
  },
  {
    path: "/settings/staff",
    element: (
      <ProtectedRoute requiredRole="owner">
        <StaffPage />
      </ProtectedRoute>
    ),
  },
  {
    path: "/settings/templates",
    element: (
      <ProtectedRoute requiredRole="owner">
        <TemplateListPage />
      </ProtectedRoute>
    ),
  },
  {
    path: "/settings/templates/new",
    element: (
      <ProtectedRoute requiredRole="owner">
        <TemplateEditPage />
      </ProtectedRoute>
    ),
  },
  {
    path: "/settings/templates/edit/:id",
    element: (
      <ProtectedRoute requiredRole="owner">
        <TemplateEditPage />
      </ProtectedRoute>
    ),
  },
  {
    path: "/settings/templates/browse",
    element: (
      <ProtectedRoute requiredRole="owner">
        <SystemTemplateBrowsePage />
      </ProtectedRoute>
    ),
  },
  {
    path: "/settings/audit-log",
    element: (
      <ProtectedRoute requiredRole="owner">
        <AuditLogPage />
      </ProtectedRoute>
    ),
  },
  {
    path: "/settings/add-location",
    element: (
      <ProtectedRoute requiredRole="owner">
        <AddLocationPage />
      </ProtectedRoute>
    ),
  },
  {
    path: "/onboarding",
    element: <OnboardingPage />,
  },
  {
    path: "*",
    element: <NotFoundPage />,
  },
])
