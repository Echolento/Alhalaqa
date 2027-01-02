import { redirect } from 'next/navigation'
import { DashboardHomeView } from '@/components/dashboard/dashboard-home'
import { callerHasClaimedStudents } from '@/lib/claim-actions'
import { buildLiveOverview, buildMonthOverview } from '@/lib/month-billing'
import { loadTeacherRoster, resolveMonthParam } from '@/lib/teacher-overview'

export default async function DashboardHomePage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string; overdue?: string; claimed?: string }>
}) {
  const { month: monthParam, overdue, claimed } = await searchParams
  const now = new Date()

  // Old reminder-email CTA links (/dashboard?overdue=1) land on the live
  // overdue filter of the students list.
  if (overdue === '1') redirect('/dashboard/students?filter=overdue')

  // The payer shortcut check is independent of the roster read: run both
  // together so the page pays for one round-trip instead of two.
  const [ctx, showMyPayments] = await Promise.all([
    loadTeacherRoster(now),
    callerHasClaimedStudents(),
  ])
  if (!ctx) redirect('/auth/login')

  const month = resolveMonthParam(monthParam, now)
  const overview = buildMonthOverview(ctx.roster, ctx.defaultPrice, month, now)
  const live = buildLiveOverview(ctx.roster, ctx.defaultPrice, now)
  const todayLabel = new Intl.DateTimeFormat('ar-EG', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Africa/Cairo',
  }).format(now)

  return (
    <DashboardHomeView
      overview={overview}
      live={live}
      todayLabel={todayLabel}
      claimed={claimed === '1'}
      showMyPayments={showMyPayments}
      hasStudents={ctx.roster.entries.length > 0}
    />
  )
}
