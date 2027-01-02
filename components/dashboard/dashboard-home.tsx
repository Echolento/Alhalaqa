import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { MonthPicker } from '@/components/dashboard/month-picker'
import { CollectionsChart } from '@/components/dashboard/collections-chart'
import { MyPaymentsLink } from '@/components/dashboard/my-payments-link'
import { TeacherNotifyPrompt } from '@/components/dashboard/teacher-notify-prompt'
import { CURRENCY_SYMBOL } from '@/lib/currency'
import type { LiveOverview, MonthOverview } from '@/lib/month-billing'

const NUMBER = new Intl.NumberFormat('en-US')

function egp(amount: number): string {
  return `${NUMBER.format(amount)} ${CURRENCY_SYMBOL}`
}

function paymentDate(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return new Intl.DateTimeFormat('ar-EG', {
    day: 'numeric',
    month: 'short',
    timeZone: 'Africa/Cairo',
  }).format(d)
}

export interface DashboardHomeViewProps {
  overview: MonthOverview
  live: LiveOverview
  todayLabel: string
  claimed: boolean
  showMyPayments: boolean
  hasStudents: boolean
}

export function DashboardHomeView({
  overview,
  live,
  todayLabel,
  claimed,
  showMyPayments,
  hasStudents,
}: DashboardHomeViewProps) {
  const month = overview.monthKey

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8 pb-20">
      <div>
        <h1 className="text-2xl font-bold md:text-3xl">لوحة التحكم</h1>
        <p className="mt-1 text-sm text-muted-foreground">{todayLabel}</p>
      </div>

      {claimed ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm leading-6 text-emerald-900">
          تم نقل حلقتك التجريبية — طلابك وإعداداتك بقوا هنا في حسابك.
        </div>
      ) : null}

      <TeacherNotifyPrompt />

      <MyPaymentsLink visible={showMyPayments} />

      {!hasStudents ? (
        <div
          data-testid="dashboard-empty"
          className="rounded-lg border border-dashed border-border bg-card px-4 py-8 text-center"
        >
          <p className="text-base font-semibold">لا يوجد طلاب في حلقتك بعد</p>
          <p className="mt-1 text-sm text-muted-foreground">
            أضف أول طالب وسيظهر هنا المحصّل والمتأخرات والتحصيل الشهري.
          </p>
          <Button asChild className="mt-4 min-h-[44px]">
            <Link href="/dashboard/students">أضف طلابك</Link>
          </Button>
        </div>
      ) : null}

      {/* ── Always live: never scoped to the month picker below ───────────── */}
      <section aria-label="يحتاج انتباهك الآن" className="space-y-3" data-testid="live-section">
        <div className="grid gap-3 lg:grid-cols-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:col-span-2 lg:grid-cols-1">
            <Link
              href="/dashboard/unpaid"
              data-testid="live-pending-link"
              className="group rounded-lg border border-border bg-card p-4 transition-colors hover:border-primary/40 hover:bg-muted/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm text-muted-foreground">إيصالات بانتظار المراجعة</span>
                <ChevronLeft className="h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary" />
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span
                  data-testid="live-pending-count"
                  className="text-3xl font-bold tabular-nums text-card-foreground"
                >
                  {live.pendingReceipts}
                </span>
                <span className="text-xs text-muted-foreground">
                  {live.pendingReceipts > 0 ? 'بانتظار قرارك' : 'لا شيء بانتظارك'}
                </span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {live.pendingReceipts > 0 ? 'راجع الإيصالات وأكّد الدفع' : 'كل الإيصالات مُراجَعة'}
              </p>
            </Link>

            <Link
              href="/dashboard/students?filter=overdue"
              data-testid="live-overdue-link"
              className="group rounded-lg border border-border bg-card p-4 transition-colors hover:border-primary/40 hover:bg-muted/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm text-muted-foreground">متأخرون عن الدفع</span>
                <ChevronLeft className="h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary" />
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span
                  data-testid="live-overdue-count"
                  className="text-3xl font-bold tabular-nums text-card-foreground"
                >
                  {live.overdue.count}
                </span>
                <span className="text-xs text-muted-foreground">
                  {live.overdue.count === 0
                    ? 'لا يوجد متأخرون'
                    : `${live.overdue.count === 1 ? 'طالب' : 'طلاب'} · ${egp(live.overdue.totalOwed)}`}
                </span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {live.overdue.count > 0 ? 'اضغط لعرض المتأخرين' : 'كل الطلاب منتظمون في السداد'}
              </p>
            </Link>
          </div>

          <div
            data-testid="live-recent-payments"
            className="rounded-lg border border-border bg-card p-4 lg:col-span-3"
          >
            <h2 className="text-sm font-semibold">آخر المدفوعات</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">أحدث 5 دفعات مسجلة</p>
            {live.recentPayments.length === 0 ? (
              <p className="mt-4 rounded-md bg-muted/60 px-3 py-3 text-xs text-muted-foreground">
                لا توجد مدفوعات مسجلة بعد. أي دفعة تؤكدها ستظهر هنا فورًا.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-border/70">
                {live.recentPayments.map((p, i) => (
                  <li key={`${p.studentId}-${p.cycleKey}-${p.paidAt}-${i}`}>
                    <Link
                      href={`/dashboard/students/${p.studentId}`}
                      className="-mx-2 flex min-h-[44px] items-center justify-between gap-3 rounded-md px-2 py-2 transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium">{p.studentName}</span>
                        <span className="block text-xs text-muted-foreground">
                          {paymentDate(p.paidAt)}
                        </span>
                      </span>
                      <span className="shrink-0 text-sm font-semibold tabular-nums">
                        {egp(p.amount)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      {/* ── Month-scoped: the picker sits below the live cards and scopes ─── */}
      <section
        aria-labelledby="month-section-heading"
        className="space-y-4 border-t border-border pt-6"
        data-testid="month-section"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 id="month-section-heading" className="text-base font-semibold">
              ملخص الشهر
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              البطاقات أدناه تخص الشهر المحدد هنا
            </p>
          </div>
          <MonthPicker
            monthKey={month}
            prevHref={`/dashboard?month=${overview.prevMonthKey}`}
            nextHref={overview.nextMonthKey ? `/dashboard?month=${overview.nextMonthKey}` : null}
          />
        </div>

        <div
          data-testid="month-stats"
          className="grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-3"
        >
          <div className="bg-card p-4 md:p-5">
            <div className="text-sm text-muted-foreground">المحصّل في الشهر</div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span
                data-testid="stat-collected"
                className="text-2xl font-bold tabular-nums text-card-foreground md:text-3xl"
              >
                {NUMBER.format(overview.totals.collected)}
              </span>
              <span className="text-sm text-muted-foreground">{CURRENCY_SYMBOL}</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">نقدًا استُلم خلال الشهر</p>
          </div>

          <Link
            href={`/dashboard/students?month=${month}&filter=paid`}
            data-testid="stat-paid-link"
            className="group bg-card p-4 transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/50 md:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm text-muted-foreground">دورات مدفوعة</span>
              <ChevronLeft className="h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span
                data-testid="stat-paid"
                className="text-2xl font-bold tabular-nums text-emerald-700 md:text-3xl"
              >
                {overview.totals.paidCycles}
              </span>
              <span className="text-xs text-muted-foreground">اعرض الطلاب</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">كل دفعة في الشهر دورة</p>
          </Link>

          <Link
            href={`/dashboard/students?month=${month}&filter=unpaid`}
            data-testid="stat-unpaid-link"
            title="الطالب الأسبوعي يُحسب بعدد أسابيعه المستحقة، والإيصال قيد المراجعة يُحسب غير مدفوع حتى تؤكده."
            className="group bg-card p-4 transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/50 md:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm text-muted-foreground">دورات غير مدفوعة</span>
              <ChevronLeft className="h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span
                data-testid="stat-unpaid"
                className="text-2xl font-bold tabular-nums text-red-600 md:text-3xl"
              >
                {overview.totals.unpaidCycles}
              </span>
              <span className="text-xs text-muted-foreground">اعرض من عليهم</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">مستحقة ولم تُسوَّ بعد</p>
          </Link>
        </div>
        <CollectionsChart key={month} points={overview.chart} />
      </section>
    </div>
  )
}
