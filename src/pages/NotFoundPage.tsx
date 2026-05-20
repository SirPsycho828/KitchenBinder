import { Link } from "react-router"
import { Button } from "@/components/ui/button"
import { BookX } from "lucide-react"

export function NotFoundPage() {
  return (
    <div className="h-dvh flex flex-col items-center justify-center px-4 gap-6 bg-background">
      <div className="w-16 h-16 rounded-[8px] bg-secondary flex items-center justify-center">
        <BookX className="w-8 h-8 text-muted-foreground" />
      </div>
      <div className="text-center">
        <h1 className="font-heading text-3xl text-foreground font-semibold">Page not found</h1>
        <p className="text-sm text-muted-foreground mt-2">
          The page you're looking for doesn't exist or has been moved.
        </p>
      </div>
      <Button asChild className="rounded-[6px] bg-primary text-primary-foreground font-semibold">
        <Link to="/">Back to Home</Link>
      </Button>
    </div>
  )
}
