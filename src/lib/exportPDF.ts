import { getFunctions, httpsCallable } from "firebase/functions"
import { app } from "@/lib/firebase"

const functions = getFunctions(app)

export async function requestSingleShiftPDF(
  locationId: string,
  shiftId: string
): Promise<{ url: string }> {
  const fn = httpsCallable<
    { locationId: string; mode: string; shiftId: string },
    { url: string }
  >(functions, "generatePDF")
  const result = await fn({ locationId, mode: "single_shift", shiftId })
  return result.data
}

export async function requestDateRangePDF(
  locationId: string,
  startDate: string,
  endDate: string
): Promise<{ url: string }> {
  const fn = httpsCallable<
    { locationId: string; mode: string; startDate: string; endDate: string },
    { url: string }
  >(functions, "generatePDF")
  const result = await fn({ locationId, mode: "date_range", startDate, endDate })
  return result.data
}
