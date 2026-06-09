import { useState, useEffect, useCallback } from "react"
import { useAuth } from "@/hooks/useAuth"
import { useLocation } from "@/hooks/useLocation"
import {
  getCredentialsForLocation,
  getCredentialsForUser,
  computeCredentialStatus,
} from "@/services/credentials"
import { getUsersForLocation } from "@/services/users"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { CredentialFormDialog } from "@/components/CredentialFormDialog"
import { ShieldCheck, ChevronRight, Plus } from "lucide-react"
import type { Credential, CredentialType, User } from "@/types"
import { PageIntro } from "@/components/ux/PageIntro"
import { StatusSummary } from "@/components/ux/StatusSummary"
import { GuidanceTip } from "@/components/ux/GuidanceTip"

const CREDENTIAL_LABELS: Record<CredentialType, string> = {
  food_handler: "Food Handler Card",
  servsafe: "ServSafe Certificate",
  business_license: "Business License",
  health_permit: "Health Permit",
  other: "Other",
}

function formatExpiry(ts: { toDate: () => Date }): string {
  const d = ts.toDate()
  return `Exp: ${d.toLocaleDateString("en-US", { month: "short", year: "numeric" })}`
}

function StatusBadge({ status }: { status: ReturnType<typeof computeCredentialStatus> }) {
  return (
    <Badge
      className={cn(
        "border-transparent shrink-0 text-[10px] font-semibold rounded-[3px]",
        status === "valid" && "bg-success/10 text-success hover:bg-success/10",
        status === "expiring_soon" && "bg-warning/10 text-warning hover:bg-warning/10",
        status === "expired" && "bg-destructive/10 text-destructive hover:bg-destructive/10"
      )}
    >
      {status === "valid" && "Valid"}
      {status === "expiring_soon" && "Expiring"}
      {status === "expired" && "Expired"}
    </Badge>
  )
}

function CredentialRow({
  cred,
  onEdit,
}: {
  cred: Credential
  onEdit: (cred: Credential) => void
}) {
  const status = computeCredentialStatus(cred.expiresAt.toDate())
  const label =
    cred.type === "other" && cred.customLabel
      ? cred.customLabel
      : CREDENTIAL_LABELS[cred.type]

  return (
    <button
      type="button"
      onClick={() => onEdit(cred)}
      className="w-full flex items-center gap-3 p-4 text-left hover:bg-muted/50 transition-colors"
    >
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-foreground truncate">{label}</p>
        <p className="text-xs text-muted-foreground mt-0.5">{formatExpiry(cred.expiresAt)}</p>
      </div>
      <StatusBadge status={status} />
      <ChevronRight className="w-4 h-4 text-muted-foreground/40 shrink-0" />
    </button>
  )
}

interface PersonSectionProps {
  person: User
  credentials: Credential[]
  isOwner: boolean
  onAddCredential: (userId: string) => void
  onEditCredential: (cred: Credential) => void
}

function PersonSection({ person, credentials, isOwner, onAddCredential, onEditCredential }: PersonSectionProps) {
  const STATUS_ORDER: Record<string, number> = { expired: 0, expiring_soon: 1, valid: 2 }
  const sorted = [...credentials].sort((a, b) => {
    const sa = computeCredentialStatus(a.expiresAt.toDate())
    const sb = computeCredentialStatus(b.expiresAt.toDate())
    return (STATUS_ORDER[sa] ?? 3) - (STATUS_ORDER[sb] ?? 3)
  })

  return (
    <section>
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-xs font-semibold text-muted-foreground">
          {person.displayName || "Unnamed"}
        </h2>
        {isOwner && (
          <button
            type="button"
            onClick={() => onAddCredential(person.id)}
            className="text-xs text-primary hover:text-primary/80 font-semibold transition-colors flex items-center gap-0.5"
          >
            <Plus className="w-3 h-3" /> Add
          </button>
        )}
      </div>
      <div className="rounded-[6px] border border-border bg-card overflow-hidden divide-y divide-border">
        {sorted.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">No credentials yet</p>
        ) : (
          sorted.map((cred) => (
            <CredentialRow
              key={cred.id}
              cred={cred}
              onEdit={onEditCredential}
            />
          ))
        )}
      </div>
    </section>
  )
}

function OwnerCredentialsView({ locationId }: { locationId: string }) {
  const [users, setUsers] = useState<User[]>([])
  const [credentials, setCredentials] = useState<Credential[]>([])
  const [loading, setLoading] = useState(true)

  const [dialogOpen, setDialogOpen] = useState(false)
  const [dialogTargetUserId, setDialogTargetUserId] = useState("")
  const [dialogCredential, setDialogCredential] = useState<Credential | undefined>(undefined)

  const loadData = useCallback(async () => {
    const [userList, credList] = await Promise.all([
      getUsersForLocation(locationId),
      getCredentialsForLocation(locationId),
    ])
    setUsers(userList)
    setCredentials(credList)
  }, [locationId])

  useEffect(() => {
    setLoading(true)
    loadData().finally(() => setLoading(false))
  }, [loadData])

  function handleAddCredential(userId: string) {
    setDialogTargetUserId(userId)
    setDialogCredential(undefined)
    setDialogOpen(true)
  }

  function handleEditCredential(cred: Credential) {
    setDialogTargetUserId(cred.userId)
    setDialogCredential(cred)
    setDialogOpen(true)
  }

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center py-16">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    )
  }

  if (users.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center px-4">
        <div className="h-12 w-12 rounded-[6px] bg-muted flex items-center justify-center mb-3">
          <ShieldCheck className="h-6 w-6 text-muted-foreground" />
        </div>
        <p className="text-muted-foreground text-sm font-medium">No team members yet</p>
        <p className="text-muted-foreground/70 text-xs mt-1">
          Add staff from Settings &rarr; Staff
        </p>
      </div>
    )
  }

  const credsByUser = new Map<string, Credential[]>()
  for (const user of users) {
    credsByUser.set(user.id, [])
  }
  for (const cred of credentials) {
    if (credsByUser.has(cred.userId)) {
      credsByUser.get(cred.userId)!.push(cred)
    }
  }

  const STATUS_ORDER: Record<string, number> = { expired: 0, expiring_soon: 1, valid: 2 }
  const sortedUsers = [...users].sort((a, b) => {
    const aCreds = credsByUser.get(a.id) ?? []
    const bCreds = credsByUser.get(b.id) ?? []

    const worstStatus = (creds: Credential[]) => {
      if (creds.length === 0) return 3
      return Math.min(
        ...creds.map((c) => STATUS_ORDER[computeCredentialStatus(c.expiresAt.toDate())] ?? 3)
      )
    }

    return worstStatus(aCreds) - worstStatus(bCreds)
  })

  const validCount = credentials.filter(c => computeCredentialStatus(c.expiresAt.toDate()) === "valid").length
  const expiringCount = credentials.filter(c => computeCredentialStatus(c.expiresAt.toDate()) === "expiring_soon").length
  const expiredCount = credentials.filter(c => computeCredentialStatus(c.expiresAt.toDate()) === "expired").length

  return (
    <>
      <div className="space-y-4">
        {credentials.length > 0 && (
          <StatusSummary
            items={[
              { label: "Valid", value: validCount, color: "success" },
              { label: "Expiring", value: expiringCount, color: "warning" },
              { label: "Expired", value: expiredCount, color: "destructive" },
            ]}
          />
        )}

        <GuidanceTip id="credential-alerts">
          Credentials are checked daily. You'll receive SMS alerts when they're within 30 days of expiring, and again when expired.
        </GuidanceTip>

        {sortedUsers.map((person) => (
          <PersonSection
            key={person.id}
            person={person}
            credentials={credsByUser.get(person.id) ?? []}
            isOwner={true}
            onAddCredential={handleAddCredential}
            onEditCredential={handleEditCredential}
          />
        ))}
      </div>

      <CredentialFormDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onSaved={() => { loadData() }}
        locationId={locationId}
        targetUserId={dialogTargetUserId}
        existingCredential={dialogCredential}
      />
    </>
  )
}

function StaffCredentialsView({ userId, locationId }: { userId: string; locationId: string }) {
  const [credentials, setCredentials] = useState<Credential[]>([])
  const [loading, setLoading] = useState(true)

  const [dialogOpen, setDialogOpen] = useState(false)
  const [dialogCredential, setDialogCredential] = useState<Credential | undefined>(undefined)

  const loadCredentials = useCallback(async () => {
    const creds = await getCredentialsForUser(userId)
    setCredentials(creds)
  }, [userId])

  useEffect(() => {
    setLoading(true)
    loadCredentials().finally(() => setLoading(false))
  }, [loadCredentials])

  function handleAddCredential() {
    setDialogCredential(undefined)
    setDialogOpen(true)
  }

  function handleEditCredential(cred: Credential) {
    setDialogCredential(cred)
    setDialogOpen(true)
  }

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center py-16">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    )
  }

  const STATUS_ORDER: Record<string, number> = { expired: 0, expiring_soon: 1, valid: 2 }
  const sorted = [...credentials].sort((a, b) => {
    const sa = computeCredentialStatus(a.expiresAt.toDate())
    const sb = computeCredentialStatus(b.expiresAt.toDate())
    return (STATUS_ORDER[sa] ?? 3) - (STATUS_ORDER[sb] ?? 3)
  })

  return (
    <>
      <div className="space-y-4">
        <button
          type="button"
          onClick={handleAddCredential}
          className="w-full rounded-[6px] border border-dashed border-border py-3 text-sm font-semibold text-primary hover:border-primary hover:bg-primary/5 transition-colors flex items-center justify-center gap-1"
        >
          <Plus className="w-4 h-4" /> Add Credential
        </button>

        <div className="rounded-[6px] border border-border bg-card overflow-hidden divide-y divide-border">
          {sorted.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">No credentials yet</p>
          ) : (
            sorted.map((cred) => (
              <CredentialRow
                key={cred.id}
                cred={cred}
                onEdit={handleEditCredential}
              />
            ))
          )}
        </div>
      </div>

      <CredentialFormDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onSaved={() => { loadCredentials() }}
        locationId={locationId}
        targetUserId={userId}
        existingCredential={dialogCredential}
      />
    </>
  )
}

export function CredentialsPage() {
  const { user } = useAuth()
  const { activeLocation } = useLocation()

  if (!user) return null

  const isOwner = user.role === "owner"

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-lg mx-auto p-4 space-y-4">
        <h1 className="font-heading text-2xl text-foreground font-semibold">Credentials</h1>

        <PageIntro>
          Track food handler permits, ServSafe certs, and business licenses. You'll get alerts before they expire.
        </PageIntro>

        {isOwner && activeLocation?.id ? (
          <OwnerCredentialsView locationId={activeLocation.id} />
        ) : (
          <StaffCredentialsView userId={user.id} locationId={activeLocation?.id ?? ""} />
        )}
      </div>
    </div>
  )
}
