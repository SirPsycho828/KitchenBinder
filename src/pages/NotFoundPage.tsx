import { Link } from "react-router"
import { Button } from "@/components/ui/button"

export function NotFoundPage() {
  return (
    <div className="h-dvh flex flex-col items-center justify-center px-4 gap-4">
      <h1 className="text-xl font-semibold text-neutral-900">Page Not Found</h1>
      <p className="text-sm text-neutral-600">The page you're looking for doesn't exist.</p>
      <Button asChild>
        <Link to="/">Go Home</Link>
      </Button>
    </div>
  )
}
