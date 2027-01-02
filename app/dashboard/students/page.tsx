import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { createServiceClient } from '@/lib/supabase/service'
import { ensureJoinCode } from '@/lib/join-code-store'
import { StudentList } from '@/components/dashboard/student-list'
import { MonthPicker } from '@/components/dashboard/month-picker'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { formatMonthLabelAr } from '@/lib/billing-period'
import { SHARE_ENTRY_SEEN_COOKIE } from '@/lib/share-entry-cookie'
import { buildLiveOverview, buildMonthOverview, cairoMonthKey, matchesRosterFilter, type StudentMonthSummary } from '@/lib/month-billing'
import { loadTeacherRoster, resolveMonthParam } from '@/lib/teacher-overview'
import { CURRENCY_SYMBOL } from '@/lib/currency'
import type { DashboardStudent, StudentView } from '@/lib/types'

type RosterFilter = 'paid' | 'unpaid' | 'overdue'

const NUMBER = new Intl.NumberFormat('en-US')

function egp(amount: number): string {
  return `${NUMBER.format(amount)} ${CURRENCY_SYMBOL}`
}

function toActiveRow(s: StudentMonthSummary): DashboardStudent {
  const student = s.student
  return {
    id: student.id,
    full_name: student.name || 'طالب',
    name: student.name ?? null,
    monthly_price: s.price,
    phone: student.phone ?? null,
    payment_day: student.payment_day || 1,
    frequency: (student.frequency as string) || 'monthly',
    next_due_date: student.next_due_date ?? null,
    starts_on: student.starts_on ?? null,
    claimed_by: student.claimed_by ?? null,
    currentMonthKey: s.outstandingCycleKey,
    paidCycleKey: s.paidCycleKey,
    paymentState: s.legacyState,
    pendingProofId: s.pendingProofId,
    monthView: {
      status: s.status as NonNullable<DashboardStudent['monthView']>['status'],
      dueCount: s.dueCount,
      paidCount: s.paidCount,
      pendingCount: s.pendingCount,
      canSettle: s.canSettle,
      canUndo: s.canUndo,
      pendingProofId: s.pendingProofId,
      focusDueISO: s.focusDueISO,
    },
  }
}

function toAwaitingRow(s: StudentMonthSummary): DashboardStudent {
  const student = s.student
  return {
    id: student.id,
    full_name: student.name || 'طالب',
    name: student.name ?? null,
    monthly_price: s.price,
    phone: student.phone ?? null,
    payment_day: student.payment_day || 1,
    frequency: (student.frequency as string) || 'monthly',
    next_due_date: student.next_due_date ?? null,
    starts_on: student.starts_on ?? null,
    claimed_by: student.claimed_by ?? null,
    currentMonthKey: s.outstandingCycleKey,
    paidCycleKey: null,
    paymentState: 'awaiting_start',
    pendingProofId: null,
  }
}

export default async function StudentsPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string; filter?: string; overdue?: string }>
}) {
  const { month: monthParam, filter: rawFilter, overdue } = await searchParams
  const now = new Date()

  const requested = rawFilter ?? (overdue === '1' ? 'overdue' : undefined)
  const activeFilter: RosterFilter | undefined =
    requested === 'paid' || requested === 'unpaid' || requested === 'overdue' ? requested : undefined

  const ctx = await loadTeacherRoster(now)
  if (!ctx) redirect('/auth/login')

  // The overdue queue is live (as of today), so it always shows the current
  // month; month arrows from there step into the normal month view.
  const month =
    activeFilter === 'overdue' ? cairoMonthKey(now) : resolveMonthParam(monthParam, now)

  const overview = buildMonthOverview(ctx.roster, ctx.defaultPrice, month, now)
  const live = buildLiveOverview(ctx.roster, ctx.defaultPrice, now)
  const overdueSet = new Set(live.overdue.studentIds)

  const awaitingSummaries = overview.students.filter((s) => s.status === 'awaiting_start')
  const activeSummaries = overview.students.filter((s) => s.status !== 'awaiting_start')
  const filteredActive = activeSummaries.filter((s) =>
    matchesRosterFilter(s, activeFilter, overdueSet),
  )

  const rows: DashboardStudent[] = activeFilter
    ? filteredActive.map(toActiveRow)
    : [...filteredActive.map(toActiveRow), ...awaitingSummaries.map(toAwaitingRow)]

  const showAwaiting = !activeFilter

  // Duplicate detection for add/paste/contacts must see the WHOLE roster, not
  // just the rows on the current filtered/month view.
  const existingStudents: StudentView[] = ctx.roster.entries.map((e) => ({
    id: e.student.id,
    name: e.student.name ?? null,
    phone: e.student.phone ?? null,
  }))

  // Header reconciliation: student count ≠ cycle count for weekly students.
  const paidCycles = filteredActive.reduce((sum, s) => sum + s.paidCount, 0)
  const unpaidCycles = filteredActive.reduce((sum, s) => sum + s.unpaidCount, 0)
  const monthLabel = formatMonthLabelAr(month)

  const clearHref =
    activeFilter === 'overdue'
      ? '/dashboard/students'
      : activeFilter
        ? `/dashboard/students?month=${month}`
        : '/dashboard/students'

  const monthHref = (key: string) =>
    `/dashboard/students?month=${key}${
      activeFilter === 'paid' || activeFilter === 'unpaid' ? `&filter=${activeFilter}` : ''
    }`

  const bannerTitle =
    activeFilter === 'unpaid'
      ? 'طلاب عليهم دورات غير مدفوعة'
      : activeFilter === 'paid'
        ? 'طلاب دفعوا في الشهر'
        : 'متأخرون عن الدفع'

  const bannerSummary =
    activeFilter === 'unpaid'
      ? `${filteredActive.length} طالب · ${unpaidCycles} دورة غير مدفوعة`
      : activeFilter === 'paid'
        ? `${filteredActive.length} طالب · ${paidCycles} دورة مدفوعة`
        : `${live.overdue.count} طالب · ${egp(live.overdue.totalOwed)} متأخرة`

  // The entry card is full the first time it renders, then collapsed forever.
  const shareEntrySeen = (await cookies()).get(SHARE_ENTRY_SEEN_COOKIE)?.value === '1'

  // Join code for the entry card (omitted if unavailable — deploy-order safety).
  let joinCode: string | null = null
  try {
    // ctx.teacherId is the same teacher row getOwnTeacherId looked up again;
    // reuse it instead of paying a second Supabase round-trip on every switch.
    if (ctx.teacherId) {
      joinCode = await ensureJoinCode(createServiceClient(), ctx.teacherId)
    }
  } catch {
    joinCode = null
  }

  const emptyTitle =
    activeFilter === 'unpaid'
      ? 'لا يوجد طلاب عليهم دورات غير مدفوعة'
      : activeFilter === 'paid'
        ? 'لا يوجد طلاب دفعوا في هذا الشهر'
        : 'لا يوجد طلاب متأخرون عن الدفع'

  return (
    <div className="space-y-6 pb-20">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div className="hidden md:block">
          <h1 className="text-3xl font-bold">الطلاب</h1>
          <p className="text-muted-foreground">{monthLabel}</p>
        </div>

        <MonthPicker
          monthKey={month}
          prevHref={monthHref(overview.prevMonthKey)}
          nextHref={overview.nextMonthKey ? monthHref(overview.nextMonthKey) : null}
          className="w-full self-center sm:w-auto md:self-auto"
        />
      </div>

      {activeFilter ? (
        <div
          data-testid="roster-filter-banner"
          className="flex flex-col gap-3 rounded-lg border border-border bg-card px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <div>
            <p className="text-sm font-semibold">{bannerTitle}</p>
            <p data-testid="roster-filter-summary" className="mt-0.5 text-xs text-muted-foreground">
              {bannerSummary}
            </p>
          </div>
          <Button asChild variant="outline" size="sm" className="min-h-[44px] shrink-0">
            <Link href={clearHref} data-testid="roster-filter-clear">
              عرض كل الطلاب
            </Link>
          </Button>
        </div>
      ) : null}

      {activeFilter && filteredActive.length === 0 ? (
        <div
          data-testid="roster-filter-empty"
          className="rounded-lg border border-dashed border-border bg-card px-4 py-10 text-center"
        >
          <p className="text-base font-semibold">{emptyTitle}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {activeFilter === 'overdue'
              ? 'كل الطلاب منتظمون في السداد.'
              : `لا توجد دورات مطابقة في ${monthLabel}.`}
          </p>
          <Button asChild variant="outline" className="mt-4 min-h-[44px]">
            <Link href={clearHref}>عرض كل الطلاب</Link>
          </Button>
        </div>
      ) : (
        <StudentList
          students={rows}
          existingStudents={existingStudents}
          payments={[]}
          month={month}
          overdueIds={activeFilter === 'overdue' ? live.overdue.studentIds : []}
          showOverdue={false}
          joinCode={showAwaiting ? joinCode : null}
          shareEntryDefaultOpen={!shareEntrySeen}
          isCurrentMonth={overview.isCurrentMonth}
        />
      )}
    </div>
  )
}
