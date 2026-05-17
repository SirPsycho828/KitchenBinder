import { Navigate } from "react-router"
import { useAuth } from "@/hooks/useAuth"

export function OwnerOnly({ children }: { children: React.ReactNode }) {
  const { user } = useAuth()
  if (user?.role !== "owner") return <Navigate to="/shift" replace />
  return <>{children}</>
}
