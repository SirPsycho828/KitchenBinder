import { useState, useEffect, useCallback } from "react"
import { useNavigate } from "react-router"
import { useAuth } from "@/hooks/useAuth"
import { useLocation } from "@/hooks/useLocation"
import { getClosedShifts } from "@/services/shifts"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { ClipboardCheck, ChevronRight, AlertTriangle, Camera } from "lucide-react"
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
        "w-full text-left border-b border-border px-4 py-3",
        "hover:bg-muted/50 active:bg-muted transition-colors"
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-foreground truncate">
            {shift.templateSnapshot.name}
          </p>
          <p className="text-xs text-muted-foreground mt-0.5">
            {formatShiftDate(shift)} &middot; {formatShiftTime(shift)}
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs text-muted-foreground shrink-0">
          <span
            className={cn(
              "font-medium",
              total > 0 && completed === total ? "text-success" : "text-foreground"
            )}
          >
            {completed}/{total}
          </span>

          {flagged > 0 && (
            <span className="flex items-center gap-0.5 text-warning font-medium">
              <AlertTriangle className="h-3.5 w-3.5" />
              {flagged}
            </span>
          )}

          {photos > 0 && (
            <span className="flex items-center gap-0.5 text-muted-foreground">
              <Camera className="h-3.5 w-3.5" />
              {photos}
            </span>
          )}

          <ChevronRight className="h-4 w-4 text-muted-foreground/40" />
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
        <h1 className="font-heading text-2xl text-foreground font-semibold">History</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          {isOwner ? "All closed shifts" : "Your closed shifts"}
          {!loading && shifts.length > 0 && ` \u00B7 ${shifts.length} loaded`}
        </p>
      </div>

      {/* List */}
      {shifts.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center px-6 py-16 text-center">
          <div className="h-14 w-14 rounded-[6px] bg-muted flex items-center justify-center mb-4">
            <ClipboardCheck className="h-7 w-7 text-muted-foreground" />
          </div>
          <p className="font-heading text-lg text-foreground font-semibold">No shifts yet</p>
          <p className="text-xs text-muted-foreground mt-1">
            Closed shifts will appear here
          </p>
        </div>
      ) : (
        <div className="flex-1">
          <div className="bg-card border-y border-border">
            {shifts.map((shift) => (
              <ShiftRow
                key={shift.id}
                shift={shift}
                onClick={() => navigate(`/history/${shift.id}`)}
              />
            ))}
          </div>

          {hasMore && (
            <div className="px-4 py-4">
              <Button
                variant="outline"
                className="w-full rounded-[6px] border-border"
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
            <p className="text-center text-xs text-muted-foreground py-4">
              All shifts loaded
            </p>
          )}
        </div>
      )}
    </div>
  )
}
