function padMonth(n: number): string {
  return String(n).padStart(2, '0')
}

export function formatMonthKey(year: number, month: number): string {
  return `${year}-${padMonth(month)}-01`
}

export function getCurrentMonthKey(): string {
  const now = new Date()
  return formatMonthKey(now.getFullYear(), now.getMonth() + 1)
}

export function getMonthKey(date: Date): string {
  return formatMonthKey(date.getFullYear(), date.getMonth() + 1)
}

/**
 * Shift a YYYY-MM-01 month key by whole months using pure UTC math.
 * Never parses the key as an instant and mutates it in local time: that made
 * the result depend on the server's timezone (UTC-5 turned "next month" into
 * the same month and "previous" into two months back).
 */
export function addMonthsToMonthKey(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number)
  if (!Number.isFinite(y) || !Number.isFinite(m)) return monthKey
  const d = new Date(Date.UTC(y, m - 1 + delta, 1))
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-01`
}

export function prevMonthKey(monthKey: string): string {
  return addMonthsToMonthKey(monthKey, -1)
}

export function nextMonthKey(monthKey: string): string {
  return addMonthsToMonthKey(monthKey, 1)
}

/** True for a canonical YYYY-MM-01 key. */
export function isValidMonthKey(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-01$/.test(value)) return false
  const [y, m] = value.split('-').map(Number)
  return m >= 1 && m <= 12 && Number.isFinite(y)
}

/** Arabic month + year label for a month key (UTC-safe, Cairo-independent). */
export function formatMonthLabelAr(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number)
  if (!Number.isFinite(y) || !Number.isFinite(m)) return monthKey
  return new Intl.DateTimeFormat('ar-EG', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(y, m - 1, 1)))
}

export function getBillingMonthKey(date: Date, paymentDay?: number): string {
  const day = paymentDay || 1
  let year = date.getFullYear()
  let month = date.getMonth() + 1
  if (date.getDate() < day) {
    month -= 1
    if (month === 0) {
      month = 12
      year -= 1
    }
  }
  return formatMonthKey(year, month)
}

export function getCurrentBillingMonthKey(paymentDay?: number): string {
  return getBillingMonthKey(new Date(), paymentDay)
}

export type BillingFrequency = 'weekly' | 'biweekly' | 'monthly'

export function normalizeFrequency(f: unknown): BillingFrequency {
  return f === 'weekly' || f === 'biweekly' || f === 'monthly' ? f : 'monthly'
}

/** 0 = Sunday … 6 = Saturday; anything else is “not chosen”. */
export function normalizeWeekday(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null
  const n = Number(value)
  return Number.isInteger(n) && n >= 0 && n <= 6 ? n : null
}

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

export function formatPeriodKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}

const DAY_MS = 24 * 60 * 60 * 1000

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

// Anchor reuses payment_day: weekly phases = (anchor-1)%7 days after
// 2024-01-01 (Monday); biweekly phases = (anchor-1)%14. Stable across
// month/year boundaries; period key = cycle-start date string.
function intervalPeriodKey(date: Date, anchor: number, intervalDays: number): string {
  const a = Math.min(Math.max(anchor || 1, 1), 31)
  const ref = new Date(2024, 0, 1 + ((a - 1) % intervalDays))
  const diffDays = Math.floor((startOfDay(date).getTime() - startOfDay(ref).getTime()) / DAY_MS)
  const k = Math.floor(diffDays / intervalDays)
  const start = new Date(ref.getTime() + k * intervalDays * DAY_MS)
  return formatPeriodKey(start)
}

export function getPeriodKey(
  date: Date,
  frequency?: BillingFrequency | null,
  anchorDay?: number,
): string {
  const freq = normalizeFrequency(frequency)
  const anchor = anchorDay || 1
  if (freq === 'monthly') return getBillingMonthKey(date, anchor)
  if (freq === 'weekly') return intervalPeriodKey(date, anchor, 7)
  return intervalPeriodKey(date, anchor, 14)
}

// Due-date contract for pushes/pay screen (UI lands later).
// Monthly: clamped anchor day inside the billing month.
// Weekly/biweekly: due at cycle start (period key itself).
export function getPeriodDueDate(
  periodKey: string,
  frequency?: BillingFrequency | null,
  anchorDay?: number,
): Date {
  const freq = normalizeFrequency(frequency)
  const anchor = anchorDay || 1
  if (freq === 'monthly') {
    const [y, m] = periodKey.split('-').map(Number)
    const lastDay = new Date(y, m, 0).getDate()
    return new Date(y, m - 1, Math.min(anchor, lastDay))
  }
  const [y, m, d] = periodKey.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export interface DuePeriodInfo {
  periodKey: string
  dueDate: Date
  amount: number
}

// Amount contract: no auto-proration. Teacher's monthly_price is the
// per-cycle price; frequency change never rewrites current-period rows.
export function getDuePeriodInfo(
  date: Date,
  frequency: BillingFrequency | null | undefined,
  anchorDay: number | undefined,
  monthlyPrice: number,
): DuePeriodInfo {
  const freq = normalizeFrequency(frequency)
  const anchor = anchorDay || 1
  const periodKey = getPeriodKey(date, freq, anchor)
  return { periodKey, dueDate: getPeriodDueDate(periodKey, freq, anchor), amount: monthlyPrice || 0 }
}

/**
 * Cycle-start keys that fall inside a calendar month — the number of billing
 * cycles a student owes for that month. Monthly → the month itself (1).
 * Weekly → 4 or 5; biweekly → 2 or 3, per the student's anchor grid.
 * Uses UTC day-stepping (no DST drift) on the same grid as getPeriodKey.
 */
export function cycleStartsInMonth(
  frequency: BillingFrequency | null | undefined,
  monthKey: string,
  anchorDay?: number,
): string[] {
  const freq = normalizeFrequency(frequency)
  const [y, m] = monthKey.split('-').map(Number)
  if (freq === 'monthly') return [formatMonthKey(y, m)]

  const interval = freq === 'weekly' ? 7 : 14
  const anchor = Math.min(Math.max(anchorDay || 1, 1), 31)
  const ref = Date.UTC(2024, 0, 1 + ((anchor - 1) % interval))
  const monthStart = Date.UTC(y, m - 1, 1)
  const monthEnd = Date.UTC(y, m, 0) // day 0 → last day of month m

  const diffDays = Math.floor((monthStart - ref) / DAY_MS)
  const firstK = Math.ceil(diffDays / interval)

  const starts: string[] = []
  for (let ms = ref + firstK * interval * DAY_MS; ms <= monthEnd; ms += interval * DAY_MS) {
    if (ms < monthStart) continue
    const d = new Date(ms)
    starts.push(`${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`)
  }
  return starts
}
