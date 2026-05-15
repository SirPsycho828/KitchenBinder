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
import type { Credential, CredentialType, User } from "@/types"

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
        "border-transparent shrink-0",
        status === "valid" && "bg-green-50 text-green-700 hover:bg-green-50",
        status === "expiring_soon" && "bg-amber-50 text-amber-700 hover:bg-amber-50",
        status === "expired" && "bg-red-50 text-red-700 hover:bg-red-50"
      )}
    >
      {status === "valid" && "Valid"}
      {status === "expiring_soon" && "Expiring Soon"}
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
      className="w-full flex items-center gap-3 p-4 text-left hover:bg-neutral-50 transition-colors"
    >
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-neutral-900 truncate">{label}</p>
        <p className="text-xs text-neutral-500 mt-0.5">{formatExpiry(cred.expiresAt)}</p>
      </div>
      <StatusBadge status={status} />
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="text-neutral-400 shrink-0"
      >
        <path d="M9 18l6-6-6-6" />
      </svg>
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
  // Sort: expired → expiring_soon → valid
  const STATUS_ORDER: Record<string, number> = { expired: 0, expiring_soon: 1, valid: 2 }
  const sorted = [...credentials].sort((a, b) => {
    const sa = computeCredentialStatus(a.expiresAt.toDate())
    const sb = computeCredentialStatus(b.expiresAt.toDate())
    return (STATUS_ORDER[sa] ?? 3) - (STATUS_ORDER[sb] ?? 3)
  })

  return (
    <section>
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-xs font-semibold text-neutral-500 uppercase tracking-wide">
          {person.displayName || "Unnamed"}
        </h2>
        {isOwner && (
          <button
            type="button"
            onClick={() => onAddCredential(person.id)}
            className="text-xs text-teal-600 hover:text-teal-700 font-medium transition-colors"
          >
            + Add credential
          </button>
        )}
      </div>
      <div className="rounded-xl border border-neutral-200 bg-white overflow-hidden divide-y divide-neutral-200">
        {sorted.length === 0 ? (
          <p className="text-sm text-neutral-400 text-center py-4">No credentials yet</p>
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

// ---- Owner view ----

function OwnerCredentialsView({
  locationId,
}: {
  locationId: string
}) {
  const [users, setUsers] = useState<User[]>([])
  const [credentials, setCredentials] = useState<Credential[]>([])
  const [loading, setLoading] = useState(true)

  // Dialog state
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
        <p className="text-neutral-500 text-sm">No team members yet</p>
        <p className="text-neutral-400 text-xs mt-1">
          Add staff from the Settings &rarr; Staff page
        </p>
      </div>
    )
  }

  // Group credentials by userId
  const credsByUser = new Map<string, Credential[]>()
  for (const user of users) {
    credsByUser.set(user.id, [])
  }
  for (const cred of credentials) {
    if (credsByUser.has(cred.userId)) {
      credsByUser.get(cred.userId)!.push(cred)
    }
  }

  // Sort groups: staff with any expired credentials first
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

  return (
    <>
      <div className="space-y-4">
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

// ---- Staff view ----

function StaffCredentialsView({ userId, locationId }: { userId: string; locationId: string }) {
  const [credentials, setCredentials] = useState<Credential[]>([])
  const [loading, setLoading] = useState(true)

  // Dialog state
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
          className="w-full rounded-xl border border-dashed border-neutral-300 py-3 text-sm font-medium text-teal-600 hover:border-teal-400 hover:bg-teal-50/50 transition-colors"
        >
          + Add Credential
        </button>

        <div className="rounded-xl border border-neutral-200 bg-white overflow-hidden divide-y divide-neutral-200">
          {sorted.length === 0 ? (
            <p className="text-sm text-neutral-400 text-center py-4">No credentials yet</p>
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

// ---- Page root ----

export function CredentialsPage() {
  const { user } = useAuth()
  const { activeLocation } = useLocation()

  if (!user) return null

  const isOwner = user.role === "owner"

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-lg mx-auto p-4 space-y-4">
        <h1 className="text-xl font-semibold text-neutral-900">Credentials</h1>

        {isOwner && activeLocation?.id ? (
          <OwnerCredentialsView locationId={activeLocation.id} />
        ) : (
          <StaffCredentialsView userId={user.id} locationId={activeLocation?.id ?? ""} />
        )}
      </div>
    </div>
  )
}
