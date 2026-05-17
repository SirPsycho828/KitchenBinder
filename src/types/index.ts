import { Timestamp } from "firebase/firestore"

// --- Users ---
export interface User {
  id: string
  phone: string
  email: string
  displayName: string
  role: "owner" | "staff"
  locationIds: string[]
  activeLocationId: string | null
  createdAt: Timestamp
  lastActiveAt: Timestamp
}

// --- Locations ---
export type KitchenType = "food_truck" | "ghost_kitchen" | "commissary" | "small_kitchen"
export type CityCode = "la" | "houston" | "austin" | "miami" | "portland" | "generic"

export interface Location {
  id: string
  ownerId: string
  name: string
  type: KitchenType
  cityCode: CityCode
  address: string
  timezone: string
  expectedShiftTime: string | null
  activeShiftId: string | null
  createdAt: Timestamp
}

// --- Shifts ---
export type ShiftStatus = "open" | "closed"

export interface ShiftSummary {
  totalItems: number
  completedItems: number
  flaggedItems: number
  photoCount: number
}

export interface Shift {
  id: string
  locationId: string
  openedBy: string
  closedBy: string | null
  templateId: string
  templateSnapshot: TemplateSnapshot
  status: ShiftStatus
  openedAt: Timestamp
  closedAt: Timestamp | null
  photoCount: number
  summary: ShiftSummary | null
}

// --- Log Entries ---
export type LogEntryType = "checklist" | "temperature" | "cleaning"
export type TemperatureUnit = "F" | "C"

export interface LogEntry {
  id: string
  type: LogEntryType
  label: string
  completed: boolean
  value: string | null
  unit: TemperatureUnit | null
  flagged: boolean
  notes: string
  photoIds: string[]
  completedBy: string | null
  completedAt: Timestamp | null
  sortOrder: number
}

// --- Templates ---
export type TemplateSource = "system" | "custom"

export interface TemplateItem {
  label: string
  type: LogEntryType
  required: boolean
  unit: TemperatureUnit | null
  minValue: number | null
  maxValue: number | null
  sortOrder: number
}

export interface Template {
  id: string
  locationId: string | null
  name: string
  source: TemplateSource
  kitchenType: KitchenType | null
  cityCode: CityCode | null
  items: TemplateItem[]
  isActive: boolean
  createdAt: Timestamp
  updatedAt: Timestamp
}

export type TemplateSnapshot = Omit<Template, "createdAt" | "updatedAt" | "isActive">

// --- Staff Invites ---
export type InviteStatus = "pending" | "claimed"

export interface StaffInvite {
  id: string
  phone: string
  locationId: string
  invitedBy: string
  displayName: string
  status: InviteStatus
  createdAt: Timestamp
  claimedAt: Timestamp | null
}

// --- Credentials ---
export type CredentialType =
  | "food_handler"
  | "servsafe"
  | "business_license"
  | "health_permit"
  | "other"

export type CredentialStatus = "valid" | "expiring_soon" | "expired"
export type AlertTier = "60d" | "30d" | "14d" | "7d" | null

export interface Credential {
  id: string
  userId: string
  locationId: string
  type: CredentialType
  customLabel: string
  issuedAt: Timestamp | null
  expiresAt: Timestamp
  photoPath: string
  status: CredentialStatus
  lastAlertSent: AlertTier
  createdAt: Timestamp
  updatedAt: Timestamp
}

// --- Overrides ---
export interface Override {
  id: string
  locationId: string
  credentialId: string
  userId: string
  approvedBy: string
  reason: string
  reasonDetail: string
  daysExpired: number
  shiftId: string
  createdAt: Timestamp
}

// --- FCM Tokens ---
export interface FcmToken {
  id: string
  userId: string
  token: string
  createdAt: Timestamp
  updatedAt: Timestamp
}

// --- Notification Log ---
export type NotificationChannel = "push" | "sms"
export type NotificationType = "credential_expiring" | "credential_expired" | "shift_not_opened" | "shift_closed_summary"

export interface NotificationLogEntry {
  id: string
  userId: string
  type: NotificationType
  channel: NotificationChannel
  success: boolean
  locationId: string
  createdAt: Timestamp
}
