import { PDFDocument, PDFPage, PDFFont, StandardFonts, rgb } from "pdf-lib"

// US Letter: 612 x 792 points
const PAGE_WIDTH = 612
const PAGE_HEIGHT = 792
const MARGIN = 54 // 0.75in
const USABLE_WIDTH = PAGE_WIDTH - MARGIN * 2 // 504
const USABLE_HEIGHT = PAGE_HEIGHT - MARGIN * 2 // 684
const BOTTOM_Y = MARGIN + 20 // min y before new page
const HEADER_RESERVED = 30 // space reserved for header at top

// Font sizes
const SIZE_TITLE = 20
const SIZE_HEADING = 14
const SIZE_SUBHEADING = 11
const SIZE_BODY = 10
const SIZE_SMALL = 8

// Colors
const BLACK = rgb(0, 0, 0)
const GRAY = rgb(0.4, 0.4, 0.4)
const LIGHT_GRAY = rgb(0.85, 0.85, 0.85)

export interface CoverPageData {
  locationName: string
  kitchenType: string
  cityCode: string
  address: string
  dateRange: string
  totalShifts: number
  avgCompletion: number
  flaggedItems: number
  overrideCount: number
  generatedAt: string
}

export interface CredentialRow {
  staffName: string
  type: string
  issued: string
  expires: string
  status: string
}

export interface OverrideRow {
  date: string
  staffName: string
  credential: string
  daysExpired: number
  reason: string
  detail: string
  approvedBy: string
}

export interface ShiftDetail {
  date: string
  dayOfWeek: string
  templateName: string
  openedTime: string
  openedBy: string
  closedTime: string
  closedBy: string
  completed: number
  total: number
  photos: number
  flagged: number
}

export interface EntryRow {
  type: string
  label: string
  completed: boolean
  value: string
  range: string
  time: string
  by: string
  flagged: boolean
  notes: string
}

export class PdfBuilder {
  private doc: PDFDocument
  private font: PDFFont
  private boldFont: PDFFont
  private pages: PDFPage[] = []
  private currentPage: PDFPage
  private y: number
  private locationName: string

  constructor(
    doc: PDFDocument,
    font: PDFFont,
    boldFont: PDFFont,
    locationName: string
  ) {
    this.doc = doc
    this.font = font
    this.boldFont = boldFont
    this.locationName = locationName
    // Add first page
    this.currentPage = this.addPage()
    this.y = PAGE_HEIGHT - MARGIN - HEADER_RESERVED
  }

  static async create(locationName: string): Promise<PdfBuilder> {
    const doc = await PDFDocument.create()
    const font = await doc.embedFont(StandardFonts.Helvetica)
    const boldFont = await doc.embedFont(StandardFonts.HelveticaBold)
    return new PdfBuilder(doc, font, boldFont, locationName)
  }

  private addPage(): PDFPage {
    const page = this.doc.addPage([PAGE_WIDTH, PAGE_HEIGHT])
    this.pages.push(page)
    this.currentPage = page
    this.y = PAGE_HEIGHT - MARGIN - HEADER_RESERVED
    return page
  }

  newPage(): PDFPage {
    return this.addPage()
  }

  private ensureSpace(needed: number): void {
    if (this.y - needed < BOTTOM_Y) {
      this.newPage()
    }
  }

  private drawText(
    text: string,
    x: number,
    yOverride: number | null,
    size: number,
    font: PDFFont,
    color = BLACK,
    maxWidth?: number
  ): void {
    const yPos = yOverride !== null ? yOverride : this.y
    let displayText = text

    if (maxWidth !== undefined) {
      // Truncate text to fit maxWidth
      while (
        displayText.length > 0 &&
        font.widthOfTextAtSize(displayText, size) > maxWidth
      ) {
        displayText = displayText.slice(0, -1)
      }
      if (displayText.length < text.length && displayText.length > 3) {
        displayText = displayText.slice(0, -3) + "..."
      }
    }

    this.currentPage.drawText(displayText, {
      x,
      y: yPos,
      size,
      font,
      color,
    })
  }

  private drawLine(y: number): void {
    this.currentPage.drawLine({
      start: { x: MARGIN, y },
      end: { x: PAGE_WIDTH - MARGIN, y },
      thickness: 0.5,
      color: LIGHT_GRAY,
    })
  }

  private drawSectionHeader(title: string): void {
    this.ensureSpace(24)
    this.drawText(title, MARGIN, null, SIZE_HEADING, this.boldFont, BLACK)
    this.y -= 4
    this.drawLine(this.y)
    this.y -= 14
  }

  private drawTableHeader(columns: Array<{ label: string; x: number; width: number }>): void {
    this.ensureSpace(20)
    for (const col of columns) {
      this.drawText(col.label, col.x, null, SIZE_SMALL, this.boldFont, GRAY, col.width)
    }
    this.y -= 4
    this.drawLine(this.y)
    this.y -= 12
  }

  private drawTableRow(
    cells: Array<{ text: string; x: number; width: number }>,
    rowSize = SIZE_BODY
  ): void {
    this.ensureSpace(16)
    for (const cell of cells) {
      this.drawText(cell.text, cell.x, null, rowSize, this.font, BLACK, cell.width)
    }
    this.y -= rowSize + 4
  }

  finalizeHeadersFooters(): void {
    this.pages.forEach((page, index) => {
      const pageNum = index + 1
      const total = this.pages.length

      // Header: location name left, page number right
      page.drawText(this.locationName, {
        x: MARGIN,
        y: PAGE_HEIGHT - MARGIN + 10,
        size: SIZE_SMALL,
        font: this.boldFont,
        color: GRAY,
      })
      const pageLabel = `Page ${pageNum} of ${total}`
      const pageLabelWidth = this.font.widthOfTextAtSize(pageLabel, SIZE_SMALL)
      page.drawText(pageLabel, {
        x: PAGE_WIDTH - MARGIN - pageLabelWidth,
        y: PAGE_HEIGHT - MARGIN + 10,
        size: SIZE_SMALL,
        font: this.font,
        color: GRAY,
      })

      // Header line
      page.drawLine({
        start: { x: MARGIN, y: PAGE_HEIGHT - MARGIN + 4 },
        end: { x: PAGE_WIDTH - MARGIN, y: PAGE_HEIGHT - MARGIN + 4 },
        thickness: 0.5,
        color: LIGHT_GRAY,
      })

      // Footer: "KitchenBinder" centered
      const footerText = "KitchenBinder — Confidential"
      const footerWidth = this.font.widthOfTextAtSize(footerText, SIZE_SMALL)
      page.drawText(footerText, {
        x: PAGE_WIDTH / 2 - footerWidth / 2,
        y: MARGIN - 16,
        size: SIZE_SMALL,
        font: this.font,
        color: GRAY,
      })
    })
  }

  addCoverPage(data: CoverPageData): void {
    // Use the first page (already created), reset y for cover layout
    this.currentPage = this.pages[0]
    this.y = PAGE_HEIGHT - MARGIN - 60

    // Title block
    this.drawText("KitchenBinder", MARGIN, null, SIZE_TITLE, this.boldFont, BLACK)
    this.y -= SIZE_TITLE + 6
    this.drawText("Food Safety Compliance Report", MARGIN, null, SIZE_HEADING, this.font, GRAY)
    this.y -= SIZE_HEADING + 20

    // Location info
    this.drawText(data.locationName, MARGIN, null, SIZE_HEADING, this.boldFont)
    this.y -= SIZE_HEADING + 4
    this.drawText(`${data.kitchenType}  |  ${data.cityCode}`, MARGIN, null, SIZE_BODY, this.font, GRAY)
    this.y -= SIZE_BODY + 2
    this.drawText(data.address, MARGIN, null, SIZE_BODY, this.font, GRAY)
    this.y -= SIZE_BODY + 20

    // Date range
    this.drawLine(this.y + 10)
    this.y -= 6
    this.drawText(`Report Period: ${data.dateRange}`, MARGIN, null, SIZE_SUBHEADING, this.boldFont)
    this.y -= SIZE_SUBHEADING + 16

    // Summary stats — two columns
    const colW = USABLE_WIDTH / 2
    const col2 = MARGIN + colW

    this.drawText("Total Shifts", MARGIN, null, SIZE_SMALL, this.font, GRAY)
    this.drawText("Avg Completion", col2, null, SIZE_SMALL, this.font, GRAY)
    this.y -= SIZE_SMALL + 2
    this.drawText(String(data.totalShifts), MARGIN, null, SIZE_HEADING, this.boldFont)
    this.drawText(`${data.avgCompletion.toFixed(1)}%`, col2, null, SIZE_HEADING, this.boldFont)
    this.y -= SIZE_HEADING + 14

    this.drawText("Flagged Items", MARGIN, null, SIZE_SMALL, this.font, GRAY)
    this.drawText("Override Events", col2, null, SIZE_SMALL, this.font, GRAY)
    this.y -= SIZE_SMALL + 2
    this.drawText(String(data.flaggedItems), MARGIN, null, SIZE_HEADING, this.boldFont)
    this.drawText(String(data.overrideCount), col2, null, SIZE_HEADING, this.boldFont)
    this.y -= SIZE_HEADING + 24

    this.drawLine(this.y + 4)
    this.y -= 12

    this.drawText(`Generated: ${data.generatedAt}`, MARGIN, null, SIZE_SMALL, this.font, GRAY)
    this.y -= SIZE_SMALL + 4
    this.drawText(
      "This report is confidential and intended for authorized personnel only.",
      MARGIN,
      null,
      SIZE_SMALL,
      this.font,
      GRAY
    )

    // Start next section on a new page
    this.newPage()
  }

  addCredentialSummary(credentials: CredentialRow[]): void {
    this.drawSectionHeader("Staff Credential Summary")

    const cols = [
      { label: "STAFF NAME", x: MARGIN, width: 130 },
      { label: "CREDENTIAL", x: MARGIN + 135, width: 120 },
      { label: "ISSUED", x: MARGIN + 260, width: 80 },
      { label: "EXPIRES", x: MARGIN + 345, width: 80 },
      { label: "STATUS", x: MARGIN + 430, width: 74 },
    ]
    this.drawTableHeader(cols)

    for (const cred of credentials) {
      this.ensureSpace(16)
      const cells = [
        { text: cred.staffName, x: cols[0].x, width: cols[0].width },
        { text: cred.type, x: cols[1].x, width: cols[1].width },
        { text: cred.issued, x: cols[2].x, width: cols[2].width },
        { text: cred.expires, x: cols[3].x, width: cols[3].width },
        { text: cred.status, x: cols[4].x, width: cols[4].width },
      ]
      this.drawTableRow(cells)
    }

    this.y -= 12
  }

  addOverrideAudit(overrides: OverrideRow[]): void {
    this.drawSectionHeader("Override Audit Log")

    if (overrides.length === 0) {
      this.drawText("No overrides recorded in this period.", MARGIN, null, SIZE_BODY, this.font, GRAY)
      this.y -= SIZE_BODY + 12
      return
    }

    const cols = [
      { label: "DATE", x: MARGIN, width: 60 },
      { label: "STAFF", x: MARGIN + 65, width: 100 },
      { label: "CREDENTIAL", x: MARGIN + 170, width: 90 },
      { label: "DAYS EXP", x: MARGIN + 265, width: 55 },
      { label: "REASON", x: MARGIN + 325, width: 80 },
      { label: "APPROVED BY", x: MARGIN + 410, width: 94 },
    ]
    this.drawTableHeader(cols)

    for (const ov of overrides) {
      this.ensureSpace(16)
      const cells = [
        { text: ov.date, x: cols[0].x, width: cols[0].width },
        { text: ov.staffName, x: cols[1].x, width: cols[1].width },
        { text: ov.credential, x: cols[2].x, width: cols[2].width },
        { text: String(ov.daysExpired), x: cols[3].x, width: cols[3].width },
        { text: ov.reason, x: cols[4].x, width: cols[4].width },
        { text: ov.approvedBy, x: cols[5].x, width: cols[5].width },
      ]
      this.drawTableRow(cells)

      // Detail line if present
      if (ov.detail) {
        this.ensureSpace(14)
        this.drawText(
          `  Detail: ${ov.detail}`,
          MARGIN,
          null,
          SIZE_SMALL,
          this.font,
          GRAY,
          USABLE_WIDTH
        )
        this.y -= SIZE_SMALL + 4
      }
    }

    this.y -= 12
  }

  addShiftDetail(shift: ShiftDetail, entries: EntryRow[]): void {
    // Always start shift detail on a new page
    this.newPage()

    // Shift header
    this.drawText(
      `${shift.dayOfWeek}, ${shift.date}`,
      MARGIN,
      null,
      SIZE_HEADING,
      this.boldFont
    )
    this.y -= SIZE_HEADING + 6

    this.drawText(
      `Template: ${shift.templateName}`,
      MARGIN,
      null,
      SIZE_BODY,
      this.font,
      GRAY
    )
    this.y -= SIZE_BODY + 4

    // Opened / Closed meta
    const col2 = MARGIN + USABLE_WIDTH / 2
    this.drawText(`Opened: ${shift.openedTime}`, MARGIN, null, SIZE_SMALL, this.font, GRAY)
    this.drawText(`by ${shift.openedBy}`, MARGIN + 90, null, SIZE_SMALL, this.font, GRAY)
    this.drawText(`Closed: ${shift.closedTime}`, col2, null, SIZE_SMALL, this.font, GRAY)
    this.drawText(`by ${shift.closedBy}`, col2 + 90, null, SIZE_SMALL, this.font, GRAY)
    this.y -= SIZE_SMALL + 4

    // Summary bar
    const pct = shift.total > 0 ? ((shift.completed / shift.total) * 100).toFixed(0) : "0"
    this.drawText(
      `Completion: ${shift.completed}/${shift.total} (${pct}%)   Photos: ${shift.photos}   Flagged: ${shift.flagged}`,
      MARGIN,
      null,
      SIZE_SMALL,
      this.boldFont,
      BLACK
    )
    this.y -= SIZE_SMALL + 10
    this.drawLine(this.y + 4)
    this.y -= 10

    // Entries table
    if (entries.length === 0) {
      this.drawText("No log entries.", MARGIN, null, SIZE_BODY, this.font, GRAY)
      this.y -= SIZE_BODY + 8
      return
    }

    const cols = [
      { label: "TYPE", x: MARGIN, width: 55 },
      { label: "ITEM", x: MARGIN + 60, width: 140 },
      { label: "DONE", x: MARGIN + 205, width: 30 },
      { label: "VALUE", x: MARGIN + 240, width: 70 },
      { label: "RANGE", x: MARGIN + 315, width: 70 },
      { label: "TIME", x: MARGIN + 390, width: 60 },
      { label: "BY", x: MARGIN + 455, width: 49 },
    ]
    this.drawTableHeader(cols)

    for (const entry of entries) {
      this.ensureSpace(16)
      const doneText = entry.completed ? "Yes" : "No"
      const cells = [
        { text: entry.type, x: cols[0].x, width: cols[0].width },
        { text: entry.label, x: cols[1].x, width: cols[1].width },
        { text: doneText, x: cols[2].x, width: cols[2].width },
        { text: entry.value, x: cols[3].x, width: cols[3].width },
        { text: entry.range, x: cols[4].x, width: cols[4].width },
        { text: entry.time, x: cols[5].x, width: cols[5].width },
        { text: entry.by, x: cols[6].x, width: cols[6].width },
      ]

      // Highlight flagged rows with a label prefix
      if (entry.flagged) {
        this.drawText("FLAG", MARGIN - 4, this.y, SIZE_SMALL, this.boldFont, GRAY)
      }
      this.drawTableRow(cells, SIZE_SMALL)

      // Notes line
      if (entry.notes) {
        this.ensureSpace(12)
        this.drawText(
          `  Notes: ${entry.notes}`,
          MARGIN,
          null,
          SIZE_SMALL,
          this.font,
          GRAY,
          USABLE_WIDTH
        )
        this.y -= SIZE_SMALL + 3
      }
    }

    this.y -= 8
  }

  async save(): Promise<Uint8Array> {
    this.finalizeHeadersFooters()
    return this.doc.save()
  }
}
