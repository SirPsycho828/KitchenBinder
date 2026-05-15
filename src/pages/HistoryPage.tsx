import { useState, useEffect, useCallback } from "react"
import { useNavigate } from "react-router"
import { useAuth } from "@/hooks/useAuth"
import { useLocation } from "@/hooks/useLocation"
import { getClosedShifts } from "@/services/shifts"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { Shift } from "@/types"
import type { DocumentSnapshot } from "firebase/firestore"

function formatShiftDate(shift: Shift): string {
  const ts = shift.closedAt ?? shift.openedAt
  return new Date(ts.toMillis()).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

function formatShiftTime(shift: Shift): string {
  const ts = shift.closedAt ?? shift.openedAt
  return new Date(ts.toMillis()).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  })
}

interface ShiftRowProps {
  shift: Shift
  onClick: () => void
}

function ShiftRow({ shift, onClick }: ShiftRowProps) {
  const summary = shift.summary
  const completed = summary?.completedItems ?? 0
  const total = summary?.totalItems ?? 0
  const flagged = summary?.flaggedItems ?? 0
  const photos = summary?.photoCount ?? shift.photoCount ?? 0

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "w-full text-left border-b border-neutral-100 px-4 py-3",
        "hover:bg-neutral-50 active:bg-neutral-100 transition-colors"
      )}
    >
      <div className="flex items-start justify-between gap-3">
        {/* Left: date + template name */}
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-neutral-900 truncate">
            {shift.templateSnapshot.name}
          </p>
          <p className="text-xs text-neutral-500 mt-0.5">
            {formatShiftDate(shift)} &middot; {formatShiftTime(shift)}
          </p>
        </div>

        {/* Right: stats */}
        <div className="flex items-center gap-3 text-xs text-neutral-500 shrink-0">
          {/* Completed */}
          <span
            className={cn(
              "font-medium",
              total > 0 && completed === total
                ? "text-green-600"
                : "text-neutral-600"
            )}
          >
            {completed}/{total}
          </span>

          {/* Flagged */}
          {flagged > 0 && (
            <span className="flex items-center gap-0.5 text-amber-500 font-medium">
              <svg className="h-3.5 w-3.5" fill="currentColor" viewBox="0 0 20 20">
                <path d="M3 2a1 1 0 011-1h1v18H3a1 1 0 01-1-1V2zm3 0h8.586a1 1 0 01.707 1.707L12 7l3.293 3.293a1 1 0 01-.707 1.707H6V2z" />
              </svg>
              {flagged}
            </span>
          )}

          {/* Photos */}
          {photos > 0 && (
            <span className="flex items-center gap-0.5 text-neutral-400">
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0z" />
              </svg>
              {photos}
            </span>
          )}

          {/* Chevron */}
          <svg className="h-4 w-4 text-neutral-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </div>
      </div>
    </button>
  )
}

export function HistoryPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { activeLocation } = useLocation()

  const [shifts, setShifts] = useState<Shift[]>([])
  const [lastDoc, setLastDoc] = useState<DocumentSnapshot | null>(null)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)

  const isOwner = user?.role === "owner"

  const loadInitial = useCallback(async () => {
    if (!activeLocation?.id) return
    setLoading(true)
    try {
      const result = await getClosedShifts(activeLocation.id, 20)
      const filtered = isOwner
        ? result.shifts
        : result.shifts.filter((s) => s.openedBy === user?.id)
      setShifts(filtered)
      setLastDoc(result.lastDoc)
      setHasMore(result.hasMore)
    } finally {
      setLoading(false)
    }
  }, [activeLocation?.id, user?.id, isOwner])

  useEffect(() => {
    loadInitial()
  }, [loadInitial])

  async function handleLoadMore() {
    if (!activeLocation?.id || !lastDoc || loadingMore) return
    setLoadingMore(true)
    try {
      const result = await getClosedShifts(activeLocation.id, 20, lastDoc)
      const filtered = isOwner
        ? result.shifts
        : result.shifts.filter((s) => s.openedBy === user?.id)
      setShifts((prev) => [...prev, ...filtered])
      setLastDoc(result.lastDoc)
      setHasMore(result.hasMore)
    } finally {
      setLoadingMore(false)
    }
  }

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    )
  }

  return (
    <div className="flex-1 flex flex-col overflow-y-auto">
      {/* Header */}
      <div className="px-4 pt-4 pb-3">
        <h1 className="text-xl font-semibold text-neutral-900">History</h1>
        <p className="text-sm text-neutral-500 mt-0.5">
          {isOwner ? "All closed shifts" : "Your closed shifts"}
        </p>
      </div>

      {/* Shift list */}
      {shifts.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center px-6 py-16 text-center">
          <div className="h-14 w-14 rounded-full bg-neutral-100 flex items-center justify-center mb-4">
            <svg className="h-7 w-7 text-neutral-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          </div>
          <p className="text-sm font-medium text-neutral-700">No completed shifts yet</p>
          <p className="text-xs text-neutral-400 mt-1">
            Closed shifts will appear here
          </p>
        </div>
      ) : (
        <div className="flex-1">
          <div className="bg-white border-y border-neutral-200 divide-y divide-neutral-100">
            {shifts.map((shift) => (
              <ShiftRow
                key={shift.id}
                shift={shift}
                onClick={() => navigate(`/history/${shift.id}`)}
              />
            ))}
          </div>

          {/* Load more */}
          {hasMore && (
            <div className="px-4 py-4">
              <Button
                variant="outline"
                className="w-full"
                onClick={handleLoadMore}
                disabled={loadingMore}
              >
                {loadingMore ? (
                  <span className="flex items-center gap-2">
                    <span className="animate-spin h-4 w-4 border-2 border-primary border-t-transparent rounded-full" />
                    Loading...
                  </span>
                ) : (
                  "Load more"
                )}
              </Button>
            </div>
          )}

          {!hasMore && shifts.length > 0 && (
            <p className="text-center text-xs text-neutral-400 py-4">
              All shifts loaded
            </p>
          )}
        </div>
      )}
    </div>
  )
}
