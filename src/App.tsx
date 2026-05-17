import { RouterProvider } from "react-router"
import { AuthProvider } from "@/contexts/AuthContext"
import { LocationProvider } from "@/contexts/LocationContext"
import { Toaster } from "@/components/ui/sonner"
import { router } from "@/router"

export default function App() {
  return (
    <AuthProvider>
      <LocationProvider>
        <RouterProvider router={router} />
        <Toaster />
      </LocationProvider>
    </AuthProvider>
  )
}
