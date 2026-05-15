import { createBrowserRouter, Navigate } from "react-router"
import { ProtectedRoute } from "./ProtectedRoute"
import { LoginPage } from "@/pages/LoginPage"
import { OnboardingPage } from "@/pages/onboarding/OnboardingPage"
import { NotFoundPage } from "@/pages/NotFoundPage"

// Placeholder pages - will be implemented in later phases
function PlaceholderPage({ name }: { name: string }) {
  return (
    <div className="flex-1 flex items-center justify-center">
      <p className="text-sm text-neutral-600">{name} - Coming soon</p>
    </div>
  )
}

export const router = createBrowserRouter([
  {
    path: "/login",
    element: <LoginPage />,
  },
  {
    path: "/",
    element: <Navigate to="/shift" replace />,
  },
  {
    path: "/shift",
    element: (
      <ProtectedRoute>
        <PlaceholderPage name="Shift" />
      </ProtectedRoute>
    ),
  },
  {
    path: "/history",
    element: (
      <ProtectedRoute>
        <PlaceholderPage name="History" />
      </ProtectedRoute>
    ),
  },
  {
    path: "/credentials",
    element: (
      <ProtectedRoute>
        <PlaceholderPage name="Credentials" />
      </ProtectedRoute>
    ),
  },
  {
    path: "/settings",
    element: (
      <ProtectedRoute requiredRole="owner">
        <PlaceholderPage name="Settings" />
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
