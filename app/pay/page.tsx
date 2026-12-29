import type { Metadata } from 'next'
import { getPayScreenInfo, listProofHistory } from '@/lib/payment-proofs'
import { listMyClaimedStudents } from '@/lib/claim-actions'
import { createClient } from '@/lib/supabase/server'
import { pageMetadata } from '@/lib/seo'
import { PayUploadContainer } from '@/components/pay/pay-upload-container'
import { PayerHub } from '@/components/pay/payer-hub'
import { PayerLogin } from '@/components/pay/payer-login'
import { Card, CardContent } from '@/components/ui/card'
import { weekdayNameAr } from '@/lib/billing-next'
import { FREQUENCY_CYCLE_WORD } from '@/lib/onboarding-copy'

export const metadata: Metadata = pageMetadata({
  title: 'متابعة الرسوم | الحلقة',
  description: 'دخول أولياء الأمور لمتابعة حالة الرسوم لدى معلم القرآن.',
  path: '/pay',
  index: false,
})

// Frozen pay-screen URL contract (see payScreenUrl in lib/push-payloads.ts):
// /pay?student=<id>&period=<periodKey>. The period param is informational —
// the server recomputes the authoritative period via getPeriodKey.
// /pay WITHOUT ?student= is the payer home hub (A3): session-owned list of
// the caller's claimed students, stacked by teacher. No session → generic
// payer OTP login (never the teacher bootstrap — see /auth/callback).
export default async function PayPage({
  searchParams,
}: {
  searchParams: Promise<{ student?: string; period?: string }>
}) {
  const { student: studentId } = await searchParams

  if (!studentId) {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return <PayerLogin />

    const listed = await listMyClaimedStudents()
    if ((listed as { error?: string }).error) {
      return (
        <div className="mx-auto w-full max-w-md p-4" dir="rtl">
          <Card>
            <CardContent className="py-8 text-center text-sm text-muted-foreground">
              {(listed as { error: string }).error}
            </CardContent>
          </Card>
        </div>
      )
    }
    return <PayerHub students={(listed as { students: [] }).students ?? []} />
  }

  const [info, history] = await Promise.all([
    getPayScreenInfo(studentId),
    listProofHistory(studentId),
  ])

  if ((info as { error?: string }).error) {
    return (
      <div className="mx-auto w-full max-w-md p-4" dir="rtl">
        <Card>
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            {(info as { error: string }).error}
          </CardContent>
        </Card>
      </div>
    )
  }

  const good = info as {
    studentId: string
    studentName: string
    periodKey: string
    amount: number
    dueDate: string
    instapayLink: string | null
    instapayHandle: string | null
    hasPending: boolean
    isPaidForPeriod: boolean
    isPaidUp?: boolean
    isAwaitingStart?: boolean
    startsOn?: string | null
    frequency?: string | null
    paymentState?: string
    paidLastPeriod?: boolean
    periodLabel: string
  }

  const proofs =
    (history as { proofs?: import('@/lib/payment-proof-validation').PaymentProof[] })
      .proofs ?? []

  const frequency = good.frequency === 'weekly' || good.frequency === 'biweekly' ? good.frequency : 'monthly'
  const dueDay = new Date(good.dueDate).getDay()
  const scheduleLabel =
    frequency === 'monthly'
      ? 'كل شهر — أول الشهر'
      : `${FREQUENCY_CYCLE_WORD[frequency]} — ${weekdayNameAr(dueDay)}`
  const startsOnLabel = good.startsOn
    ? new Date(good.startsOn).toLocaleDateString('ar-EG', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : null

  return (
    <PayUploadContainer
      studentId={good.studentId}
      initialData={{
        studentName: good.studentName,
        amount: good.amount,
        periodKey: good.periodKey,
        dueDateLabel: new Date(good.dueDate).toLocaleDateString('ar-EG', {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        }),
        instapayLink: good.instapayLink,
        instapayHandle: good.instapayHandle,
        hasPending: good.hasPending,
        isPaidForPeriod: good.isPaidForPeriod,
        isPaidUp: good.isPaidUp,
        isAwaitingStart: good.isAwaitingStart,
        startsOnLabel,
        scheduleLabel,
        paidLastPeriod: good.paidLastPeriod,
        periodLabel: good.periodLabel,
      }}
      initialProofs={proofs}
    />
  )
}
