import { Navigate } from "react-router"
import { useAuth } from "@/hooks/useAuth"

interface ProtectedRouteProps {
  children: React.ReactNode
  requiredRole?: "owner" | "staff"
}

export function ProtectedRoute({ children, requiredRole }: ProtectedRouteProps) {
  const { firebaseUser, user, loading } = useAuth()

  if (loading) {
    return (
      <div className="h-dvh flex items-center justify-center">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    )
  }

  if (!firebaseUser) {
    return <Navigate to="/login" replace />
  }

  // User authenticated but no user doc - needs onboarding
  if (!user) {
    return <Navigate to="/onboarding" replace />
  }

  // User has no location - needs onboarding
  if (!user.locationIds || user.locationIds.length === 0) {
    return <Navigate to="/onboarding" replace />
  }

  // Role check
  if (requiredRole && user.role !== requiredRole) {
    return <Navigate to="/shift" replace />
  }

  return <>{children}</>
}
