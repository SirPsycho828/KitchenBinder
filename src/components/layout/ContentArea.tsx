import type { ReactNode } from "react"

interface ContentAreaProps {
  children: ReactNode
}

export function ContentArea({ children }: ContentAreaProps) {
  return (
    <main className="flex-1 overflow-y-auto">
      <div className="max-w-md mx-auto px-4 py-4 space-y-4">
        {children}
      </div>
    </main>
  )
}
