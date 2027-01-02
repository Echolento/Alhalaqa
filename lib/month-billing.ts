// lib/month-billing.ts
// Month-scoped view of billing, derived from the ONE roster read
// (loadRosterBilling → entry.state is still the source of truth for "what is
// outstanding today"). This module answers a different question: "what does
// the selected month look like?" — cycles due/settled inside that month,
// money actually received inside that month (Cairo calendar), plus the
// always-live cards (pending receipts, overdue, recent payments).
//
// Pure: no DB, no network — the interface IS the test surface.
//
// Definitions (locked with the product owner):
// - Cash collected for a month = SUM(amount_paid) of settled rows whose
//   paid_at falls inside that month in Africa/Cairo, regardless of which
//   cycle the payment belongs to.
// - Paid/unpaid counts are per CYCLE starting in the month (weekly ≈ 4–5).
//   A cycle counts as unpaid once its due date has arrived and it is not
//   settled; a pending receipt is unsettled (counts as unpaid). Cycles whose
//   due date is still ahead are "upcoming" and are excluded from both counts.
// - A student who has not started yet is excluded from the counts; they are
//   only listed (as "لم يبدأ بعد") in the current month's roster.
// - Overdue stays live: each overdue student owes every due, unsettled,
//   non-pending cycle up to today.

import {
  addMonthsToMonthKey,
  normalizeFrequency,
  type BillingFrequency,
} from '@/lib/billing-period'
import { outstandingDueISO, parseISODate } from '@/lib/billing-next'
import type { PaymentState } from '@/lib/billing-state'
import { getOverdueStudents } from '@/lib/overdue'
import type {
  RosterBilling,
  RosterBillingEntry,
  RosterProofRow,
  RosterStudentRow,
} from '@/lib/roster-billing'

const DAY_MS = 24 * 60 * 60 * 1000
const CAIRO_TZ = 'Africa/Cairo'

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

function cairoParts(value: Date | string): { year: string; month: string; day: string } {
  const date = typeof value === 'string' ? new Date(value) : value
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: CAIRO_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date)
  const pick = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
  return { year: pick('year'), month: pick('month'), day: pick('day') }
}

/** YYYY-MM-01 of the Cairo calendar month containing this instant. */
export function cairoMonthKey(value: Date | string): string {
  const { year, month } = cairoParts(value)
  return `${year}-${month}-01`
}

/** YYYY-MM-DD of the Cairo calendar day containing this instant. */
export function cairoTodayISO(value: Date): string {
  const { year, month, day } = cairoParts(value)
  return `${year}-${month}-${day}`
}

function isValidDate(value: unknown): value is string | Date {
  if (typeof value === 'string') return !Number.isNaN(new Date(value).getTime())
  return value instanceof Date && !Number.isNaN(value.getTime())
}

function monthOfKey(key: string): string {
  return `${key.slice(0, 7)}-01`
}

/**
 * Cycle-start keys of the student's grid that fall inside a calendar month.
 * Monthly → the month itself. Weekly/biweekly → dates in the month congruent
 * to the student's canonical outstanding due date (next_due_date), NOT the
 * legacy payment_day field which may not match the chosen weekday.
 */
export function cycleKeysInMonth(
  anchorISO: string,
  frequency: BillingFrequency | null | undefined,
  monthKey: string,
): string[] {
  const freq = normalizeFrequency(frequency)
  const [y, m] = monthKey.split('-').map(Number)
  if (freq === 'monthly') return [formatMonthKeyUTC(y, m)]

  const interval = freq === 'weekly' ? 7 : 14
  const [ay, am, ad] = anchorISO.split('-').map(Number)
  const anchorMs = Date.UTC(ay, (am || 1) - 1, ad || 1)
  const monthStart = Date.UTC(y, m - 1, 1)
  const monthEnd = Date.UTC(y, m, 0)

  const diff = Math.floor((monthStart - anchorMs) / DAY_MS)
  const firstK = Math.ceil(diff / interval)
  const keys: string[] = []
  for (let k = firstK; k < firstK + 8; k++) {
    const ms = anchorMs + k * interval * DAY_MS
    if (ms > monthEnd) break
    if (ms < monthStart) continue
    const d = new Date(ms)
    keys.push(`${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`)
  }
  return keys
}

function formatMonthKeyUTC(year: number, month: number): string {
  return `${year}-${pad2(month)}-01`
}

function monthlyDueISO(monthKey: string, day: number): string {
  const [y, m] = monthKey.split('-').map(Number)
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate()
  const clamped = Math.min(Math.max(Number.isFinite(day) ? day : 1, 1), last)
  return `${y}-${pad2(m)}-${pad2(clamped)}`
}

function priceOf(student: RosterStudentRow, defaultPrice: number): number {
  const own = Number(student.monthly_price)
  if (Number.isFinite(own) && own > 0) return own
  return Number(defaultPrice) || 0
}

/** Does this period key belong to the calendar month? */
function keyInMonth(key: string, frequency: BillingFrequency, monthKey: string): boolean {
  return frequency === 'monthly' ? monthOfKey(key) === monthKey : key.slice(0, 7) === monthKey.slice(0, 7)
}

export type CycleStatus = 'paid' | 'pending' | 'unpaid' | 'upcoming'

export interface MonthCycle {
  /** Payment/proof history key (month-first for monthly, cycle-start for intervals). */
  key: string
  dueISO: string
  status: CycleStatus
  amount: number
}

export type StudentMonthStatus =
  | 'paid'
  | 'partial'
  | 'pending'
  | 'unpaid'
  | 'upcoming'
  | 'awaiting_start'
  | 'not_started'

export interface StudentMonthSummary {
  student: RosterStudentRow
  monthKey: string
  price: number
  status: StudentMonthStatus
  cycles: MonthCycle[]
  /** Cycles counted in the month: settled + due-arrived + pending. */
  dueCount: number
  paidCount: number
  /** Due cycles not settled; pending receipts included. */
  unpaidCount: number
  pendingCount: number
  upcomingCount: number
  /** unpaidCount × price */
  amountOwed: number
  /** Canonical outstanding cycle (from billingState). */
  outstandingCycleKey: string
  paidCycleKey: string | null
  legacyState: PaymentState
  /** Pending receipt for the outstanding cycle when it sits in this month. */
  pendingProofId: string | null
  /** The outstanding cycle is in this month and settled-able from here. */
  canSettle: boolean
  /** Paid in the current month (the displayed month) → undo lives here. */
  canUndo: boolean
  /** Earliest unsettled due date in the month (or the month's first cycle). */
  focusDueISO: string | null
}

/**
 * Build one student's month summary. `today` is the real "now" — cycles after
 * today are upcoming and never count as unpaid.
 */
export function buildStudentMonthSummary(
  entry: RosterBillingEntry,
  monthKey: string,
  today: Date,
  defaultPrice: number,
): StudentMonthSummary {
  const { student, state, rows, proofs, pendingProofId } = entry
  const freq = normalizeFrequency(student.frequency)
  const price = priceOf(student, defaultPrice)
  const todayISO = cairoTodayISO(today)
  const currentMonth = cairoMonthKey(today)
  const isCurrentMonth = monthKey === currentMonth
  const startsOn = student.starts_on ?? null

  const base = {
    student,
    monthKey,
    price,
    outstandingCycleKey: state.cycleKey,
    paidCycleKey: state.paidCycleKey,
    legacyState: state.paymentState,
    cycles: [] as MonthCycle[],
    dueCount: 0,
    paidCount: 0,
    unpaidCount: 0,
    pendingCount: 0,
    upcomingCount: 0,
    amountOwed: 0,
    pendingProofId: null as string | null,
    canSettle: false,
    canUndo: false,
    focusDueISO: null as string | null,
  }

  // Not started yet: only the current month lists them (as "لم يبدأ بعد").
  if (state.paymentState === 'awaiting_start') {
    return {
      ...base,
      status: isCurrentMonth ? 'awaiting_start' : 'not_started',
    }
  }

  // A student who joined after the selected month does not belong to it.
  if (startsOn && monthKey.slice(0, 7) < startsOn.slice(0, 7)) {
    return { ...base, status: 'not_started' }
  }

  const anchorISO = outstandingDueISO(student, today)
  const anchorDay = parseISODate(anchorISO).getDate()
  const keys = cycleKeysInMonth(anchorISO, freq, monthKey).filter((k) =>
    !startsOn || (freq === 'monthly' ? k.slice(0, 7) >= startsOn.slice(0, 7) : k >= startsOn),
  )

  const cycles: MonthCycle[] = keys.map((key) => {
    const paid = rows.some((r) => String(r.month) === key && !!r.paid)
    const pending = proofs.some((p) => p.period_key === key)
    const dueISO =
      freq === 'monthly'
        ? key === state.cycleKey
          ? state.dueISO
          : monthlyDueISO(key, anchorDay)
        : key
    // A reopened outstanding cycle is owed even when its due date is ahead —
    // mirror billingState's rule so the card and list never disagree.
    const forcedDue = key === state.cycleKey && state.paymentState === 'unpaid'
    const status: CycleStatus = paid
      ? 'paid'
      : pending
        ? 'pending'
        : dueISO <= todayISO || forcedDue
          ? 'unpaid'
          : 'upcoming'
    return { key, dueISO, status, amount: price }
  })

  const paidCount = cycles.filter((c) => c.status === 'paid').length
  const pendingCount = cycles.filter((c) => c.status === 'pending').length
  const strictUnpaid = cycles.filter((c) => c.status === 'unpaid').length
  const upcomingCount = cycles.filter((c) => c.status === 'upcoming').length
  const dueCount = cycles.length - upcomingCount
  const unpaidCount = dueCount - paidCount
  const status: StudentMonthStatus =
    dueCount === 0
      ? 'upcoming'
      : paidCount === dueCount
        ? 'paid'
        : paidCount > 0
          ? 'partial'
          : strictUnpaid === 0 && pendingCount > 0
            ? 'pending'
            : 'unpaid'

  const outstandingCycle = cycles.find((c) => c.key === state.cycleKey) ?? null
  const outstandingPending = !!outstandingCycle && outstandingCycle.status === 'pending'
  // Current month behaves as before: any actually-unpaid student can be
  // settled inline (multi-month debtors included; the action targets their
  // oldest outstanding cycle). Other months only settle the cycle that sits
  // in the displayed month.
  const canSettle = isCurrentMonth
    ? state.paymentState === 'unpaid'
    : !!outstandingCycle && outstandingCycle.status === 'unpaid'
  const canUndo =
    isCurrentMonth &&
    state.paymentState === 'paid' &&
    !!state.paidCycleKey &&
    keyInMonth(state.paidCycleKey, freq, monthKey)

  const focusDueISO =
    (cycles.find((c) => c.status === 'unpaid' || c.status === 'pending') ??
      cycles.find((c) => c.status === 'paid'))?.dueISO ?? null

  return {
    ...base,
    status,
    cycles,
    dueCount,
    paidCount,
    unpaidCount,
    pendingCount,
    upcomingCount,
    amountOwed: unpaidCount * price,
    pendingProofId: outstandingPending ? pendingProofId : null,
    canSettle,
    canUndo,
    focusDueISO,
  }
}

/** Per-card DTO handed to the students list when it renders a month. */
export interface StudentMonthView {
  status: Exclude<StudentMonthStatus, 'awaiting_start' | 'not_started'>
  dueCount: number
  paidCount: number
  pendingCount: number
  canSettle: boolean
  canUndo: boolean
  pendingProofId: string | null
  focusDueISO: string | null
}

export interface ChartPoint {
  monthKey: string
  amount: number
  selected: boolean
}

export interface MonthOverview {
  monthKey: string
  currentMonthKey: string
  isCurrentMonth: boolean
  prevMonthKey: string
  /** Null when already at the current month — the forward arrow stops there. */
  nextMonthKey: string | null
  /** Students belonging to this month (awaiting-start included in current month). */
  students: StudentMonthSummary[]
  totals: {
    collected: number
    paidCycles: number
    unpaidCycles: number
    pendingCycles: number
    dueCycles: number
  }
  /** Six calendar months ending at the selected month. */
  chart: ChartPoint[]
}

function collectedByMonth(roster: RosterBilling): Map<string, number> {
  const byMonth = new Map<string, number>()
  for (const row of roster.payments) {
    if (!row.paid || !isValidDate(row.paid_at)) continue
    const key = cairoMonthKey(row.paid_at)
    byMonth.set(key, (byMonth.get(key) ?? 0) + (Number(row.amount_paid) || 0))
  }
  return byMonth
}

export function buildMonthOverview(
  roster: RosterBilling,
  defaultPrice: number,
  monthKey: string,
  today: Date,
): MonthOverview {
  const currentMonthKey = cairoMonthKey(today)
  const summaries = roster.entries
    .map((entry) => buildStudentMonthSummary(entry, monthKey, today, defaultPrice))
    .filter((s) => s.status !== 'not_started')

  const totals = { collected: 0, paidCycles: 0, unpaidCycles: 0, pendingCycles: 0, dueCycles: 0 }
  for (const s of summaries) {
    if (s.status === 'awaiting_start') continue
    totals.paidCycles += s.paidCount
    totals.unpaidCycles += s.unpaidCount
    totals.pendingCycles += s.pendingCount
    totals.dueCycles += s.dueCount
  }

  const byMonth = collectedByMonth(roster)
  const collected = byMonth.get(monthKey) ?? 0
  totals.collected = collected

  const chart: ChartPoint[] = []
  for (let i = 5; i >= 0; i--) {
    const key = addMonthsToMonthKey(monthKey, -i)
    chart.push({ monthKey: key, amount: byMonth.get(key) ?? 0, selected: i === 0 })
  }

  const isCurrentMonth = monthKey === currentMonthKey
  return {
    monthKey,
    currentMonthKey,
    isCurrentMonth,
    prevMonthKey: addMonthsToMonthKey(monthKey, -1),
    nextMonthKey: isCurrentMonth ? null : addMonthsToMonthKey(monthKey, 1),
    students: summaries,
    totals,
    chart,
  }
}

export interface RecentPayment {
  studentId: string
  studentName: string
  amount: number
  paidAt: string
  cycleKey: string
}

export interface LiveOverview {
  /** Receipts waiting for the teacher's verdict (all cycles, all months). */
  pendingReceipts: number
  overdue: {
    count: number
    totalOwed: number
    studentIds: string[]
  }
  /** Latest 5 settled payments by paid_at, regardless of the selected month. */
  recentPayments: RecentPayment[]
}

/**
 * Everything in the "always live" cards: pending receipts, overdue students +
 * the money owed, and the latest payments. Never scoped to a month.
 */
export function buildLiveOverview(
  roster: RosterBilling,
  defaultPrice: number,
  today: Date,
): LiveOverview {
  const todayISO = cairoTodayISO(today)
  const currentMonth = monthOfKey(todayISO)

  const overdueList = getOverdueStudents(
    roster.entries.map(({ student }) => ({
      id: student.id,
      name: student.name || 'طالب',
      frequency: normalizeFrequency(student.frequency),
      next_due_date: student.next_due_date,
      starts_on: student.starts_on,
    })),
    roster.payments.map((p) => ({
      student_id: String(p.student_id),
      month: String(p.month),
      paid: !!p.paid,
    })),
    today,
    0,
    roster.proofs.map((p) => ({
      student_id: String(p.student_id),
      period_key: String(p.period_key),
      status: 'pending',
    })),
  )

  const byId = new Map(roster.entries.map((e) => [e.student.id, e]))
  let totalOwed = 0
  const studentIds: string[] = []
  for (const o of overdueList) {
    const entry = byId.get(o.id)
    if (!entry) continue
    studentIds.push(o.id)
    totalOwed += owedAcrossHistory(entry, defaultPrice, today, currentMonth)
  }

  const nameById = new Map(roster.entries.map((e) => [e.student.id, e.student.name || 'طالب']))
  const recentPayments: RecentPayment[] = roster.payments
    .filter((row) => row.paid && isValidDate(row.paid_at))
    .map((row) => ({
      studentId: String(row.student_id),
      studentName: nameById.get(String(row.student_id)) ?? 'طالب',
      amount: Number(row.amount_paid) || 0,
      paidAt: String(row.paid_at),
      cycleKey: String(row.month),
    }))
    .sort((a, b) => new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime())
    .slice(0, 5)

  return {
    pendingReceipts: roster.proofs.filter((p) => isPendingProof(p)).length,
    overdue: { count: studentIds.length, totalOwed, studentIds },
    recentPayments,
  }
}

function isPendingProof(p: RosterProofRow): boolean {
  // loadRosterBilling only fetches pending rows; the explicit check keeps the
  // rule safe if a caller ever passes a wider set.
  return (p as { status?: string }).status === undefined || (p as { status?: string }).status === 'pending'
}

/** Sum of all due, unsettled, non-pending cycles from the student's start up to today. */
function owedAcrossHistory(
  entry: RosterBillingEntry,
  defaultPrice: number,
  today: Date,
  currentMonth: string,
): number {
  const { student, state, rows } = entry
  const price = priceOf(student, defaultPrice)
  const todayISO = cairoTodayISO(today)
  const freq = normalizeFrequency(student.frequency)
  const startsOn = student.starts_on ?? null

  // Earliest month that can carry debt for this student.
  const candidates: string[] = []
  if (startsOn) candidates.push(monthOfKey(startsOn))
  if (student.next_due_date) candidates.push(monthOfKey(student.next_due_date))
  for (const r of rows) {
    const m = String(r.month || '')
    if (/^\d{4}-\d{2}/.test(m)) candidates.push(monthOfKey(m))
  }
  let cursor = candidates.length ? candidates.sort()[0] : currentMonth
  if (cursor > currentMonth) cursor = currentMonth

  const anchorISO = outstandingDueISO(student, today)
  let owedCycles = 0

  for (let i = 0; i < 180; i++) {
    const keys = cycleKeysInMonth(anchorISO, freq, cursor).filter((k) =>
      !startsOn || (freq === 'monthly' ? k.slice(0, 7) >= startsOn.slice(0, 7) : k >= startsOn),
    )
    for (const key of keys) {
      const paid = rows.some((r) => String(r.month) === key && !!r.paid)
      const pending = entry.proofs.some((p) => p.period_key === key)
      const dueISO =
        freq === 'monthly'
          ? key === state.cycleKey
            ? state.dueISO
            : monthlyDueISO(key, parseISODate(anchorISO).getDate())
          : key
      const forcedDue = key === state.cycleKey && state.paymentState === 'unpaid'
      if (!paid && !pending && (dueISO <= todayISO || forcedDue)) owedCycles++
    }
    if (cursor === currentMonth) break
    cursor = addMonthsToMonthKey(cursor, 1)
  }

  return owedCycles * price
}

/** Convenience: does the summary belong in the given filtered list? */
export function matchesRosterFilter(
  summary: StudentMonthSummary,
  filter: string | null | undefined,
  overdueIds?: Set<string>,
): boolean {
  switch (filter) {
    case 'paid':
      return summary.paidCount > 0
    case 'unpaid':
      return summary.unpaidCount > 0
    case 'overdue':
      return !!overdueIds?.has(summary.student.id)
    default:
      return true
  }
}
