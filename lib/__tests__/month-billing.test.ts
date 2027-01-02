import { describe, it, expect } from 'vitest'
import {
  buildLiveOverview,
  buildMonthOverview,
  buildStudentMonthSummary,
  cairoMonthKey,
  cairoTodayISO,
  cycleKeysInMonth,
  matchesRosterFilter,
} from '@/lib/month-billing'
import { billingState } from '@/lib/billing-state'
import type {
  RosterBilling,
  RosterBillingEntry,
  RosterPaymentRow,
  RosterProofRow,
  RosterStudentRow,
} from '@/lib/roster-billing'

const DAY = new Date('2027-01-01T10:00:00Z') // Jan 1, 12:00 Cairo

function makeEntry(
  student: RosterStudentRow,
  rows: RosterPaymentRow[] = [],
  proofs: RosterProofRow[] = [],
  today: Date = DAY,
): RosterBillingEntry {
  const state = billingState({
    student: {
      frequency: student.frequency,
      next_due_date: student.next_due_date,
      starts_on: student.starts_on,
    },
    payments: rows.map((r) => ({ month: String(r.month), paid: !!r.paid })),
    proofs: proofs.map((p) => ({ period_key: p.period_key, status: 'pending' })),
    today,
  })
  return {
    student,
    state,
    rows,
    proofs,
    pendingProofId: proofs.find((p) => p.period_key === state.cycleKey)?.id ?? null,
  }
}

function makeRoster(entries: RosterBillingEntry[]): RosterBilling {
  return {
    entries,
    payments: entries.flatMap((e) => e.rows),
    proofs: entries.flatMap((e) => e.proofs),
  }
}

function row(
  studentId: string,
  month: string,
  amount: number,
  paidAt: string | null,
  paid = true,
): RosterPaymentRow {
  return { student_id: studentId, month, paid, amount_paid: paid ? amount : 0, paid_at: paid ? paidAt : null }
}

const monthlyStudent = (over: Partial<RosterStudentRow> = {}): RosterStudentRow => ({
  id: 'm1',
  name: 'أحمد',
  monthly_price: 200,
  payment_day: 1,
  frequency: 'monthly',
  next_due_date: '2027-01-01',
  starts_on: '2026-12-01',
  ...over,
})

const weeklyStudent = (over: Partial<RosterStudentRow> = {}): RosterStudentRow => ({
  id: 'w1',
  name: 'محمد',
  monthly_price: 100,
  payment_day: 1,
  frequency: 'weekly',
  next_due_date: '2027-01-02',
  starts_on: '2026-12-26',
  ...over,
})

describe('Cairo calendar boundaries', () => {
  it('places a UTC timestamp just before midnight UTC in the Cairo month', () => {
    // 2026-12-31 22:30 UTC = 2027-01-01 00:30 Cairo → January
    expect(cairoMonthKey('2026-12-31T22:30:00Z')).toBe('2027-01-01')
    // 2026-12-31 21:30 UTC = 2026-12-31 23:30 Cairo → December
    expect(cairoMonthKey('2026-12-31T21:30:00Z')).toBe('2026-12-01')
  })

  it('cairoTodayISO follows the Cairo day, not the UTC day', () => {
    expect(cairoTodayISO(new Date('2026-12-31T22:30:00Z'))).toBe('2027-01-01')
  })
})

describe('cycleKeysInMonth', () => {
  it('monthly is exactly the month key', () => {
    expect(cycleKeysInMonth('2027-03-15', 'monthly', '2027-01-01')).toEqual(['2027-01-01'])
  })

  it('weekly follows the next_due_date weekday, not payment_day', () => {
    // Jan 2 2027 is a Saturday. payment_day is 1 (legacy default) — ignored.
    expect(cycleKeysInMonth('2027-01-02', 'weekly', '2027-01-01')).toEqual([
      '2027-01-02',
      '2027-01-09',
      '2027-01-16',
      '2027-01-23',
      '2027-01-30',
    ])
  })

  it('biweekly yields 2–3 starts on the same fortnightly grid', () => {
    const keys = cycleKeysInMonth('2027-01-02', 'biweekly', '2027-01-01')
    expect(keys).toEqual(['2027-01-02', '2027-01-16', '2027-01-30'])
  })
})

describe('per-cycle month counts', () => {
  it('only cycles whose due date arrived count; later ones are upcoming', () => {
    // A weekly student in good standing: paid last week (Dec 26), next due Jan 2.
    const prevPaid = [row('w1', '2026-12-26', 100, '2026-12-26T10:00:00Z')]
    const entry = makeEntry(weeklyStudent(), prevPaid)
    // Jan 1: the next cycle is due Jan 2 → nothing due yet this month.
    const before = buildStudentMonthSummary(entry, '2027-01-01', DAY, 0)
    expect(before.status).toBe('upcoming')
    expect(before.dueCount).toBe(0)
    expect(before.unpaidCount).toBe(0)
    expect(before.upcomingCount).toBe(5)

    // Jan 3: Jan 2 arrived → 1 unpaid due, 4 upcoming.
    const jan3 = new Date('2027-01-03T10:00:00Z')
    const after = buildStudentMonthSummary(makeEntry(weeklyStudent(), prevPaid, [], jan3), '2027-01-01', jan3, 0)
    expect(after.status).toBe('unpaid')
    expect(after.dueCount).toBe(1)
    expect(after.unpaidCount).toBe(1)
    expect(after.upcomingCount).toBe(4)
  })

  it('counts every settled cycle in the month — four payments count four times', () => {
    const student = weeklyStudent({ next_due_date: '2026-09-26', starts_on: '2026-09-01' })
    const rows = [
      row('w1', '2026-09-05', 100, '2026-09-05T10:00:00Z'),
      row('w1', '2026-09-12', 100, '2026-09-12T10:00:00Z'),
      row('w1', '2026-09-19', 100, '2026-09-19T10:00:00Z'),
      row('w1', '2026-09-26', 100, '2026-09-26T10:00:00Z'),
    ]
    const today = new Date('2026-10-02T10:00:00Z')
    const entry = makeEntry(student, rows, [], today)
    const s = buildStudentMonthSummary(entry, '2026-09-01', today, 0)
    expect(s.status).toBe('paid')
    expect(s.dueCount).toBe(4)
    expect(s.paidCount).toBe(4)
    expect(s.unpaidCount).toBe(0)
  })

  it('a partly-paid weekly student is partial, appears in paid and unpaid filters', () => {
    const student = weeklyStudent({ next_due_date: '2027-01-16', starts_on: '2027-01-02' })
    const rows = [
      row('w1', '2027-01-02', 100, '2027-01-02T10:00:00Z'),
      row('w1', '2027-01-09', 100, '2027-01-09T10:00:00Z'),
    ]
    const today = new Date('2027-01-20T10:00:00Z')
    const s = buildStudentMonthSummary(makeEntry(student, rows, [], today), '2027-01-01', today, 0)
    expect(s.dueCount).toBe(3) // Jan 2, 9, 16 due; Jan 23, 30 upcoming
    expect(s.paidCount).toBe(2)
    expect(s.unpaidCount).toBe(1)
    expect(s.status).toBe('partial')
    expect(matchesRosterFilter(s, 'paid')).toBe(true)
    expect(matchesRosterFilter(s, 'unpaid')).toBe(true)
  })

  it('a pending receipt is unsettled and counts as unpaid', () => {
    const student = monthlyStudent({ next_due_date: '2027-01-01' })
    const proofs: RosterProofRow[] = [{ id: 'pf1', student_id: 'm1', period_key: '2027-01-01' }]
    const s = buildStudentMonthSummary(makeEntry(student, [], proofs), '2027-01-01', DAY, 0)
    expect(s.status).toBe('pending')
    expect(s.pendingCount).toBe(1)
    expect(s.unpaidCount).toBe(1)
    expect(s.paidCount).toBe(0)
    expect(s.pendingProofId).toBe('pf1')
    expect(matchesRosterFilter(s, 'unpaid')).toBe(true)
  })

  it('students who have not started are excluded; awaiting-start only shows in the current month', () => {
    const future = monthlyStudent({
      id: 'f1',
      starts_on: '2027-02-01',
      next_due_date: '2027-02-01',
    })
    const roster = makeRoster([makeEntry(future)])
    const jan = buildMonthOverview(roster, 0, '2027-01-01', DAY)
    expect(jan.students).toHaveLength(1)
    expect(jan.students[0].status).toBe('awaiting_start')
    expect(jan.totals.unpaidCycles).toBe(0)
    expect(jan.totals.paidCycles).toBe(0)

    const dec = buildMonthOverview(roster, 0, '2026-12-01', DAY)
    expect(dec.students).toHaveLength(0)
  })

  it('falls back to the teacher default price when the student has none', () => {
    const student = monthlyStudent({ monthly_price: null })
    const s = buildStudentMonthSummary(makeEntry(student), '2027-01-01', DAY, 350)
    expect(s.price).toBe(350)
    expect(s.amountOwed).toBe(350)
  })
})

describe('cash collected + chart', () => {
  it('sums by paid_at in Cairo month regardless of the cycle month, ignoring pending/undone', () => {
    const student = monthlyStudent({ starts_on: '2026-11-01' })
    const rows = [
      // A December cycle paid on Jan 1 Cairo (Dec 31 22:30 UTC) → January cash.
      row('m1', '2026-12-01', 300, '2026-12-31T22:30:00Z'),
      // A January cycle paid Dec 31 Cairo (21:00 UTC) → December cash.
      row('m1', '2027-01-01', 250, '2026-12-31T21:00:00Z'),
      // Unsettled row never counts.
      row('m1', '2026-11-01', 999, null, false),
    ]
    const roster = makeRoster([makeEntry(student, rows)])
    const jan = buildMonthOverview(roster, 0, '2027-01-01', DAY)
    const dec = buildMonthOverview(roster, 0, '2026-12-01', DAY)
    expect(jan.totals.collected).toBe(300)
    expect(dec.totals.collected).toBe(250)
    // Pending receipts are never collected.
    expect(buildLiveOverview(roster, 0, DAY).pendingReceipts).toBe(0)
  })

  it('builds a six-month series ending at the selected month', () => {
    const student = monthlyStudent({ starts_on: '2026-11-01' })
    const rows = [row('m1', '2026-12-01', 300, '2026-12-31T22:30:00Z')]
    const jan = buildMonthOverview(makeRoster([makeEntry(student, rows)]), 0, '2027-01-01', DAY)
    expect(jan.chart.map((p) => p.monthKey)).toEqual([
      '2026-08-01',
      '2026-09-01',
      '2026-10-01',
      '2026-11-01',
      '2026-12-01',
      '2027-01-01',
    ])
    expect(jan.chart.map((p) => p.amount)).toEqual([0, 0, 0, 0, 0, 300])
    expect(jan.chart.filter((p) => p.selected)).toHaveLength(1)
    expect(jan.chart[5].selected).toBe(true)
  })

  it('stops the next arrow at the current month', () => {
    const roster = makeRoster([])
    expect(buildMonthOverview(roster, 0, '2027-01-01', DAY).nextMonthKey).toBeNull()
    const dec = buildMonthOverview(roster, 0, '2026-12-01', DAY)
    expect(dec.nextMonthKey).toBe('2027-01-01')
    expect(dec.prevMonthKey).toBe('2026-11-01')
  })
})

describe('month actions', () => {
  it('allows settling a past month only when the outstanding cycle sits in it', () => {
    const today = new Date('2027-01-05T10:00:00Z')
    const student = monthlyStudent({
      starts_on: '2026-11-01',
      next_due_date: '2026-12-01',
    })
    const entry = makeEntry(student, [], [], today)

    const dec = buildStudentMonthSummary(entry, '2026-12-01', today, 0)
    expect(dec.status).toBe('unpaid')
    expect(dec.canSettle).toBe(true)
    expect(dec.canUndo).toBe(false)

    // Viewing November (a past month before the debt): the oldest outstanding
    // cycle is December, not November — no mark-paid button here.
    const nov = buildStudentMonthSummary(entry, '2026-11-01', today, 0)
    expect(nov.canSettle).toBe(false)

    // Viewing January (the current month): behaves as before — the debtor can
    // be settled inline even though their oldest unpaid cycle is December.
    const jan = buildStudentMonthSummary(entry, '2027-01-01', today, 0)
    expect(jan.status).toBe('unpaid')
    expect(jan.canSettle).toBe(true)
    expect(jan.outstandingCycleKey).toBe('2026-12-01')
  })

  it('current month: multi-month debtor can settle inline; paid-up and upcoming students cannot', () => {
    const today = new Date('2027-01-10T10:00:00Z')
    const debtor = monthlyStudent({
      starts_on: '2026-12-01',
      next_due_date: '2026-12-01',
    })
    const debtorEntry = makeEntry(debtor, [], [], today)
    const jan = buildStudentMonthSummary(debtorEntry, '2027-01-01', today, 0)
    expect(jan.status).toBe('unpaid')
    expect(jan.canSettle).toBe(true)

    // Paid up for January: no settle button.
    const paid = monthlyStudent({ starts_on: '2027-01-01', next_due_date: '2027-01-01' })
    const paidEntry = makeEntry(paid, [row('m1', '2027-01-01', 200, '2027-01-03T10:00:00Z')], [], today)
    const paidJan = buildStudentMonthSummary(paidEntry, '2027-01-01', today, 0)
    expect(paidJan.legacyState).toBe('paid')
    expect(paidJan.canSettle).toBe(false)

    // Paid December, January not due until the 15th: covered/upcoming, no button.
    const ahead = monthlyStudent({
      starts_on: '2026-12-01',
      next_due_date: '2026-12-01',
      payment_day: 15,
    })
    const aheadEntry = makeEntry(ahead, [row('m1', '2026-12-01', 200, '2026-12-05T10:00:00Z')], [], new Date('2027-01-05T10:00:00Z'))
    const aheadJan = buildStudentMonthSummary(aheadEntry, '2027-01-01', new Date('2027-01-05T10:00:00Z'), 0)
    expect(aheadJan.legacyState).toBe('paid')
    expect(aheadJan.canSettle).toBe(false)

    // Pending receipt on the outstanding cycle: review the receipt, don't blind-settle.
    const proof: RosterProofRow = { id: 'pf1', student_id: 'm1', period_key: '2026-12-01' }
    const pendingEntry = makeEntry(debtor, [], [proof], today)
    expect(buildStudentMonthSummary(pendingEntry, '2027-01-01', today, 0).canSettle).toBe(false)
  })

  it('shows undo only in the current month for the cycle paid inside it', () => {
    const today = new Date('2027-01-15T10:00:00Z')
    const student = monthlyStudent({
      starts_on: '2027-01-01',
      next_due_date: '2027-02-01',
    })
    const rows = [row('m1', '2027-01-01', 200, '2027-01-05T10:00:00Z')]
    const entry = makeEntry(student, rows, [], today)
    const jan = buildStudentMonthSummary(entry, '2027-01-01', today, 0)
    expect(jan.status).toBe('paid')
    expect(jan.canUndo).toBe(true)
    expect(jan.canSettle).toBe(false)
    // December came before the student joined → not part of that month.
    expect(buildStudentMonthSummary(entry, '2026-12-01', today, 0).status).toBe('not_started')
  })
})

describe('live overview', () => {
  it('counts pending receipts, overdue students + owed money, and latest 5 payments', () => {
    // Overdue monthly student: joined Dec 1, never paid; by Jan 10 owes Dec + Jan.
    const debtor = monthlyStudent({
      id: 'd1',
      name: 'سعيد',
      starts_on: '2026-12-01',
      next_due_date: '2026-12-01',
      monthly_price: 200,
    })
    // Paid-up student with 6 payment rows (to test limit 5).
    const paidUp = monthlyStudent({
      id: 'p1',
      name: 'خالد',
      starts_on: '2026-06-01',
      next_due_date: '2026-12-01',
      monthly_price: 150,
    })
    const paidRows = [6, 7, 8, 9, 10, 11].map((m, i) =>
      row('p1', `2026-${String(m).padStart(2, '0')}-01`, 150, `2026-${String(m).padStart(2, '0')}-03T10:00:00Z`),
    )
    const pendingProof: RosterProofRow = { id: 'pf9', student_id: 'p1', period_key: '2026-12-01' }
    const today = new Date('2027-01-10T10:00:00Z')
    const roster = makeRoster([makeEntry(debtor, [], [], today), makeEntry(paidUp, paidRows, [pendingProof], today)])

    const live = buildLiveOverview(roster, 0, today)
    expect(live.pendingReceipts).toBe(1)
    expect(live.overdue.count).toBe(1)
    expect(live.overdue.studentIds).toEqual(['d1'])
    expect(live.overdue.totalOwed).toBe(400) // Dec + Jan cycles × 200
    expect(live.recentPayments).toHaveLength(5)
    expect(live.recentPayments[0].paidAt).toBe('2026-11-03T10:00:00Z')
    expect(live.recentPayments[0].studentName).toBe('خالد')
    expect(live.recentPayments[0].amount).toBe(150)
  })

  it('does not call a student with a pending receipt overdue', () => {
    const student = monthlyStudent({ starts_on: '2026-12-01', next_due_date: '2026-12-01' })
    const proof: RosterProofRow = { id: 'pf1', student_id: 'm1', period_key: '2026-12-01' }
    const today = new Date('2027-01-10T10:00:00Z')
    const live = buildLiveOverview(makeRoster([makeEntry(student, [], [proof], today)]), 0, today)
    expect(live.overdue.count).toBe(0)
    expect(live.overdue.totalOwed).toBe(0)
    expect(live.pendingReceipts).toBe(1)
  })
})
