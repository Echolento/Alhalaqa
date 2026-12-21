'use client'

// PROTOTYPE — throwaway (branch: prototype/try-flow, issue #40).
// Progress screen: real billingState numbers for the demo students, with
// mark-paid/undo so the state machine can be exercised on monthly defaults.

import { useMemo } from 'react'
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Lock,
  Plus,
  Undo2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import type { BillingState } from '@/lib/billing-state'
import { formatDueDateAr } from '@/lib/billing-next'
import { CURRENCY_SYMBOL } from '@/lib/currency'
import { cn } from '@/lib/utils'
import { ClaimBanner } from './claim-banner'
import { computeRoster, type DemoState, type DemoStudent } from './demo-state'

export function ProgressStep(props: {
  state: DemoState
  today: Date
  onTogglePaid: (studentId: string) => void
  onOpenClaim: () => void
  onAddStudents: () => void
  onBack: () => void
}) {
  const { state, today } = props

  const rows = useMemo(() => computeRoster(state, today), [state, today])

  const paidRows = rows.filter((r) => r.st.paymentState === 'paid')
  const unpaidRows = rows.filter(
    (r) => r.st.paymentState !== 'paid' && r.st.paymentState !== 'awaiting_start',
  )
  const awaitingRows = rows.filter((r) => r.st.paymentState === 'awaiting_start')

  const collected = paidRows.reduce((sum, r) => sum + (Number(r.student.monthly_price) || 0), 0)
  const outstanding = unpaidRows.reduce((sum, r) => sum + (Number(r.student.monthly_price) || 0), 0)
  const expectedHere = collected + outstanding
  const pct = expectedHere > 0 ? Math.round((collected / expectedHere) * 100) : 0

  const nextStart = useMemo(() => {
    const upcoming = rows
      .filter((r) => r.st.paymentState === 'awaiting_start')
      .map((r) => r.st.dueISO)
      .sort()
    return upcoming[0] ?? null
  }, [rows])

  const monthLabel = today.toLocaleDateString('ar-EG', { month: 'long', year: 'numeric' })

  return (
    <section className="container mx-auto px-4 md:px-6 pt-6 md:pt-10 pb-28">
      <div className="max-w-2xl mx-auto space-y-5">
        <ClaimBanner onOpenClaim={props.onOpenClaim} />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-balance">حلقتك</h1>
            <p className="text-sm text-muted-foreground">{monthLabel}</p>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={props.onAddStudents}
            className="min-h-[44px] font-bold bg-transparent"
          >
            <Plus className="w-4 h-4" />
            إضافة طالب
          </Button>
        </div>

        {rows.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center space-y-3">
              <p className="font-bold text-lg">لسه مفيش طلاب</p>
              <p className="text-sm text-muted-foreground">ضيف طلابك الأول عشان تشوف الأرقام.</p>
              <Button type="button" onClick={props.onAddStudents} className="min-h-[44px] font-bold">
                <Plus className="w-4 h-4" />
                ضيف طلابك
              </Button>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Summary panel — one surface, hairline separators */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-px overflow-hidden rounded-lg border bg-border">
              <SummaryTile label="تحت الحساب" value={`${rows.length}`} hint="طالب" />
              <SummaryTile
                label="دفعوا"
                value={`${paidRows.length}`}
                hint={`${collected} ${CURRENCY_SYMBOL}`}
                tone="good"
              />
              <SummaryTile
                label="لسه عليهم"
                value={`${unpaidRows.length}`}
                hint={`${outstanding} ${CURRENCY_SYMBOL}`}
                tone={unpaidRows.length > 0 ? 'bad' : 'neutral'}
              />
              <SummaryTile
                label="لم يبدأ بعد"
                value={`${awaitingRows.length}`}
                hint={nextStart ? `يبدأ ${formatDueDateAr(nextStart)}` : '—'}
                tone="sky"
              />
            </div>

            {/* Progress bar */}
            <Card>
              <CardContent className="p-4 md:p-5 space-y-3">
                {expectedHere > 0 ? (
                  <>
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="font-bold">
                        حصّلت {collected} من {expectedHere} {CURRENCY_SYMBOL}
                      </span>
                      <span className="font-extrabold text-primary tabular-nums">{pct}%</span>
                    </div>
                    <div
                      className="h-2.5 w-full rounded-full bg-muted overflow-hidden"
                      role="progressbar"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={pct}
                      aria-label="نسبة التحصيل"
                    >
                      <div
                        className="h-full rounded-full bg-primary transition-all duration-500 motion-reduce:transition-none"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground leading-6">
                    لسه مفيش مستحقات — أول استحقاق{' '}
                    <span className="font-bold text-foreground">
                      {nextStart ? formatDueDateAr(nextStart) : '—'}
                    </span>
                    . لما يحين الموعد هيتحسب لكل طالب اللي عليه.
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Student list */}
            <div className="space-y-3">
              {rows.map(({ student, st }) => (
                <StudentRow
                  key={student.id}
                  student={student}
                  state={st}
                  onToggle={() => props.onTogglePaid(student.id)}
                />
              ))}
            </div>
          </>
        )}

        {/* Locked feature example (non-goal gate) */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-lg bg-muted/40 px-4 py-3">
          <span className="w-9 h-9 rounded-md bg-background flex items-center justify-center shrink-0">
            <Lock className="w-4 h-4 text-muted-foreground" />
          </span>
          <div className="flex-1">
            <p className="text-sm font-bold">كود انضمام لأولياء الأمور وتنبيهات الدفع</p>
            <p className="text-xs text-muted-foreground leading-5">
              يتاح لما تنشئ حساب — أولياء الأمور يتابعوا حالة الدفع من عندهم.
            </p>
          </div>
          <Button
            type="button"
            onClick={props.onOpenClaim}
            className="min-h-[44px] font-bold shrink-0"
          >
            إنشاء حساب
          </Button>
        </div>

        <button
          type="button"
          onClick={props.onBack}
          className="mx-auto flex items-center gap-1 rounded-md px-2 py-1 text-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          رجوع للطلاب
        </button>
      </div>

      {/* Persistent bottom claim bar — the account option stays in reach while scrolling */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background">
        <div className="container mx-auto max-w-2xl px-4 py-3 flex items-center justify-between gap-3">
          <p className="text-sm font-bold leading-5">
            <span className="hidden sm:inline">كل اللي عملته هنا ينتقل معاك لحسابك.</span>
            <span className="sm:hidden">احفظ حلقتك دلوقتي</span>
          </p>
          <Button
            type="button"
            data-testid="claim-bottom"
            onClick={props.onOpenClaim}
            className="min-h-[46px] px-5 font-extrabold shrink-0"
          >
            إنشاء حساب مجاناً
            <ArrowLeft className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </section>
  )
}

function SummaryTile(props: {
  label: string
  value: string
  hint: string
  tone?: 'good' | 'bad' | 'sky' | 'neutral'
}) {
  const hintTone =
    props.tone === 'good'
      ? 'text-emerald-700'
      : props.tone === 'bad'
        ? 'text-red-700'
        : props.tone === 'sky'
          ? 'text-sky-700'
          : 'text-muted-foreground'
  return (
    <div className="bg-card p-3 md:p-4 space-y-0.5">
      <p className="text-xs text-muted-foreground">{props.label}</p>
      <p className="text-2xl font-extrabold leading-tight tabular-nums text-foreground">
        {props.value}
      </p>
      <p className={cn('text-xs truncate', hintTone)}>{props.hint}</p>
    </div>
  )
}

function StudentRow(props: {
  student: DemoStudent
  state: BillingState
  onToggle: () => void
}) {
  const { student, state } = props
  const isPaid = state.paymentState === 'paid'
  const isAwaiting = state.paymentState === 'awaiting_start'
  const isOverdue = state.isOverdue && state.daysOverdue > 0

  return (
    <Card
      className={cn(
        'overflow-hidden border shadow-none',
        isPaid && 'bg-emerald-50/50 border-emerald-100',
        isAwaiting && 'bg-sky-50/40 border-sky-100',
        !isPaid && !isAwaiting && isOverdue && 'bg-red-50/40 border-red-100',
      )}
    >
      <CardContent className="p-3 md:p-4 flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex items-start gap-3 min-w-0 flex-1">
          <span className="mt-0.5 shrink-0">
            {isPaid ? (
              <CheckCircle2 className="w-6 h-6 text-emerald-600" />
            ) : isAwaiting ? (
              <Clock className="w-6 h-6 text-sky-600" />
            ) : (
              <Clock className="w-6 h-6 text-red-500" />
            )}
          </span>
          <div className="min-w-0 space-y-1">
            <h3 className="font-black text-lg truncate">{student.name}</h3>
            <div className="flex flex-wrap items-center gap-1.5">
              {isPaid ? (
                <Badge className="bg-emerald-100 text-emerald-800 border-transparent">مدفوع</Badge>
              ) : isAwaiting ? (
                <Badge className="bg-sky-100 text-sky-700 border-transparent">لم يبدأ بعد</Badge>
              ) : isOverdue ? (
                <Badge className="bg-red-100 text-red-700 border-transparent">
                  متأخر {state.daysOverdue} يوم
                </Badge>
              ) : (
                <Badge className="bg-red-100 text-red-700 border-transparent">غير مدفوع</Badge>
              )}
              {student.phone ? (
                <span dir="ltr" className="text-xs text-muted-foreground tabular-nums">
                  {student.phone}
                </span>
              ) : (
                <span className="text-xs text-muted-foreground">بدون رقم</span>
              )}
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-muted-foreground">
              <span>
                الاشتراك:{' '}
                <span className="font-bold text-primary">
                  {student.monthly_price} {CURRENCY_SYMBOL}
                </span>
              </span>
              <span>
                {isAwaiting ? 'يبدأ' : 'الاستحقاق'} {formatDueDateAr(state.dueISO)}
              </span>
              <span>{state.periodLabel}</span>
            </div>
          </div>
        </div>

        <div className="shrink-0 sm:w-[132px] flex sm:justify-end">
          {isPaid ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`تراجع عن دفع ${student.name}`}
              title="تراجع عن الدفع"
              data-testid={`undo-${student.name}`}
              onClick={props.onToggle}
              className="h-11 w-11 text-red-600 hover:text-red-700 hover:bg-red-50"
            >
              <Undo2 className="w-4 h-4" />
            </Button>
          ) : (
            <Button
              type="button"
              data-testid={`pay-${student.name}`}
              onClick={props.onToggle}
              className="w-full sm:w-auto min-h-[44px] font-bold bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              تحديد كمدفوع
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
