import { onCall, HttpsError } from "firebase-functions/v2/https"
import { getFirestore, Timestamp } from "firebase-admin/firestore"
import { getStorage } from "firebase-admin/storage"
import { PdfBuilder } from "./lib/pdfBuilder"

const db = getFirestore()

// Format a Firestore Timestamp (or null) to a readable date/time string
function fmtTimestamp(ts: Timestamp | undefined | null): string {
  if (!ts) return "—"
  const d = ts.toDate()
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

function fmtDate(ts: Timestamp | undefined | null): string {
  if (!ts) return "—"
  const d = ts.toDate()
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

function fmtTime(ts: Timestamp | undefined | null): string {
  if (!ts) return "—"
  const d = ts.toDate()
  return d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })
}

function dayOfWeek(ts: Timestamp | undefined | null): string {
  if (!ts) return "—"
  return ts.toDate().toLocaleDateString("en-US", { weekday: "long" })
}

export const generatePDF = onCall(
  { timeoutSeconds: 120, memory: "512MiB" },
  async (request) => {
    // Auth check
    if (!request.auth) {
      throw new HttpsError("unauthenticated", "Must be signed in")
    }

    const { locationId, mode, shiftId, startDate, endDate } = request.data as {
      locationId?: string
      mode?: string
      shiftId?: string
      startDate?: string
      endDate?: string
    }

    // Validate required fields
    if (!locationId || typeof locationId !== "string") {
      throw new HttpsError("invalid-argument", "locationId is required")
    }
    if (!mode || (mode !== "single_shift" && mode !== "date_range")) {
      throw new HttpsError("invalid-argument", "mode must be 'single_shift' or 'date_range'")
    }
    if (mode === "single_shift" && (!shiftId || typeof shiftId !== "string")) {
      throw new HttpsError("invalid-argument", "shiftId is required for single_shift mode")
    }
    if (mode === "date_range" && (!startDate || !endDate)) {
      throw new HttpsError("invalid-argument", "startDate and endDate are required for date_range mode")
    }

    // Verify user belongs to this location
    const userDoc = await db.collection("users").doc(request.auth.uid).get()
    const userData = userDoc.data()
    if (!userData || userData.locationId !== locationId) {
      throw new HttpsError("permission-denied", "Not authorized for this location")
    }

    const isOwner = userData.role === "owner"

    // Date-range mode: owners only
    if (mode === "date_range" && !isOwner) {
      throw new HttpsError("permission-denied", "Only owners can export binders")
    }

    // Fetch staff name map for display
    const staffSnap = await db
      .collection("users")
      .where("locationId", "==", locationId)
      .get()
    const staffNames: Record<string, string> = {}
    staffSnap.forEach((doc) => {
      const d = doc.data()
      staffNames[doc.id] = d.displayName || d.phone || doc.id
    })

    const shiftsRef = db.collection("locations").doc(locationId).collection("shifts")

    // ── Single-shift mode ──────────────────────────────────────────────────
    if (mode === "single_shift") {
      const shiftDoc = await shiftsRef.doc(shiftId!).get()
      if (!shiftDoc.exists) {
        throw new HttpsError("not-found", "Shift not found")
      }
      const shiftData = shiftDoc.data()!

      // Staff can only export their own shifts
      if (
        !isOwner &&
        shiftData.openedBy !== request.auth.uid &&
        shiftData.closedBy !== request.auth.uid
      ) {
        throw new HttpsError("permission-denied", "Can only export your own shifts")
      }

      // Fetch log entries
      const entriesSnap = await shiftsRef
        .doc(shiftId!)
        .collection("logEntries")
        .orderBy("sortOrder")
        .get()

      const entries = entriesSnap.docs.map((doc) => {
        const e = doc.data()
        return {
          type: e.type ?? "",
          label: e.label ?? "",
          completed: e.completed === true,
          value: e.value != null ? String(e.value) : "",
          range: e.unit ? `(${e.unit})` : "",
          time: fmtTime(e.completedAt),
          by: staffNames[e.completedBy] ?? (e.completedBy ? "Staff" : "—"),
          flagged: e.flagged === true,
          notes: e.notes ?? "",
        }
      })

      const locationDoc = await db.collection("locations").doc(locationId).get()
      const locationName = locationDoc.data()?.name || "Kitchen"
      const builder = await PdfBuilder.create(locationName)

      builder.addShiftDetail(
        {
          date: fmtDate(shiftData.openedAt),
          dayOfWeek: dayOfWeek(shiftData.openedAt),
          templateName: shiftData.templateSnapshot?.name ?? "Unknown Template",
          openedTime: fmtTime(shiftData.openedAt),
          openedBy: staffNames[shiftData.openedBy] ?? "—",
          closedTime: fmtTime(shiftData.closedAt),
          closedBy: staffNames[shiftData.closedBy] ?? "—",
          completed: shiftData.summary?.completedItems ?? 0,
          total: shiftData.summary?.totalItems ?? entries.length,
          photos: shiftData.summary?.photoCount ?? 0,
          flagged: shiftData.summary?.flaggedItems ?? 0,
        },
        entries
      )

      const pdfBytes = await builder.save()
      return uploadAndSign(locationId, pdfBytes)
    }

    // ── Date-range mode ────────────────────────────────────────────────────
    const start = new Date(startDate!)
    const end = new Date(endDate!)

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      throw new HttpsError("invalid-argument", "Invalid date format")
    }

    const diffDays = (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)
    if (diffDays > 90) {
      throw new HttpsError("invalid-argument", "Date range cannot exceed 90 days")
    }

    // Query shifts in range (closed, within date window)
    const startTs = Timestamp.fromDate(start)
    const endTs = Timestamp.fromDate(end)

    const shiftsSnap = await shiftsRef
      .where("status", "==", "closed")
      .where("closedAt", ">=", startTs)
      .where("closedAt", "<=", endTs)
      .orderBy("closedAt", "asc")
      .get()

    if (shiftsSnap.empty) {
      throw new HttpsError("not-found", "No closed shifts found in the specified date range")
    }

    // Fetch location doc
    const locationDoc = await db.collection("locations").doc(locationId).get()
    const locationData = locationDoc.data() ?? {}
    const locationName: string = locationData.name ?? "Kitchen"

    // Build shift details with entries
    type ShiftWithEntries = {
      shiftData: FirebaseFirestore.DocumentData
      entries: FirebaseFirestore.DocumentData[]
    }

    const shiftsWithEntries: ShiftWithEntries[] = await Promise.all(
      shiftsSnap.docs.map(async (doc) => {
        const entriesSnap = await doc.ref.collection("logEntries").orderBy("sortOrder").get()
        return {
          shiftData: doc.data(),
          entries: entriesSnap.docs.map((e) => e.data()),
        }
      })
    )

    // Aggregate stats for cover page
    let totalCompleted = 0
    let totalItems = 0
    let totalFlagged = 0
    for (const { shiftData } of shiftsWithEntries) {
      const s = shiftData.summary
      if (s) {
        totalCompleted += s.completedItems ?? 0
        totalItems += s.totalItems ?? 0
        totalFlagged += s.flaggedItems ?? 0
      }
    }
    const avgCompletion = totalItems > 0 ? (totalCompleted / totalItems) * 100 : 0

    // Fetch credentials for this location
    const credSnap = await db
      .collection("credentials")
      .where("locationId", "==", locationId)
      .get()

    const credentials = credSnap.docs.map((doc) => {
      const c = doc.data()
      return {
        staffName: staffNames[c.userId] ?? "—",
        type: c.customLabel || c.type || "—",
        issued: fmtDate(c.issuedAt),
        expires: fmtDate(c.expiresAt),
        status: c.status ?? "—",
      }
    })

    // Fetch overrides for this location in date range
    const overridesSnap = await db
      .collection("overrides")
      .where("locationId", "==", locationId)
      .where("createdAt", ">=", startTs)
      .where("createdAt", "<=", endTs)
      .orderBy("createdAt", "asc")
      .get()

    const overrides = overridesSnap.docs.map((doc) => {
      const ov = doc.data()
      return {
        date: fmtDate(ov.createdAt),
        staffName: staffNames[ov.userId] ?? "—",
        credential: ov.credentialId ?? "—",
        daysExpired: ov.daysExpired ?? 0,
        reason: ov.reason ?? "—",
        detail: ov.reasonDetail ?? "",
        approvedBy: staffNames[ov.approvedBy] ?? (ov.approvedBy ? "Owner" : "—"),
      }
    })

    const dateRangeStr = `${start.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })} – ${end.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`

    // Build PDF
    const builder = await PdfBuilder.create(locationName)

    builder.addCoverPage({
      locationName,
      kitchenType: locationData.type ?? "—",
      cityCode: locationData.cityCode ?? "—",
      address: locationData.address ?? "—",
      dateRange: dateRangeStr,
      totalShifts: shiftsSnap.size,
      avgCompletion,
      flaggedItems: totalFlagged,
      overrideCount: overrides.length,
      generatedAt: new Date().toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
    })

    builder.addCredentialSummary(credentials)
    builder.addOverrideAudit(overrides)

    for (const { shiftData, entries } of shiftsWithEntries) {
      const mappedEntries = entries.map((e) => ({
        type: e.type ?? "",
        label: e.label ?? "",
        completed: e.completed === true,
        value: e.value != null ? String(e.value) : "",
        range: e.unit ? `(${e.unit})` : "",
        time: fmtTime(e.completedAt),
        by: staffNames[e.completedBy] ?? (e.completedBy ? "Staff" : "—"),
        flagged: e.flagged === true,
        notes: e.notes ?? "",
      }))

      builder.addShiftDetail(
        {
          date: fmtDate(shiftData.openedAt),
          dayOfWeek: dayOfWeek(shiftData.openedAt),
          templateName: shiftData.templateSnapshot?.name ?? "Unknown Template",
          openedTime: fmtTime(shiftData.openedAt),
          openedBy: staffNames[shiftData.openedBy] ?? "—",
          closedTime: fmtTime(shiftData.closedAt),
          closedBy: staffNames[shiftData.closedBy] ?? "—",
          completed: shiftData.summary?.completedItems ?? 0,
          total: shiftData.summary?.totalItems ?? entries.length,
          photos: shiftData.summary?.photoCount ?? 0,
          flagged: shiftData.summary?.flaggedItems ?? 0,
        },
        mappedEntries
      )
    }

    const pdfBytes = await builder.save()
    return uploadAndSign(locationId, pdfBytes)
  }
)

async function uploadAndSign(locationId: string, pdfBytes: Uint8Array): Promise<{ url: string }> {
  const bucket = getStorage().bucket()
  const filePath = `locations/${locationId}/exports/${Date.now()}.pdf`
  const file = bucket.file(filePath)
  await file.save(Buffer.from(pdfBytes), { contentType: "application/pdf" })
  const [url] = await file.getSignedUrl({
    action: "read",
    expires: Date.now() + 3600 * 1000,
  })
  return { url }
}
