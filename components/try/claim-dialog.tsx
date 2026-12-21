'use client'

// Claim dialog: single Continue-with-Google action + small email link.
// Both mark the pending claim intent, then hand off to the existing auth pages;
// the claim bridge on /welcome or /dashboard imports the demo data on return.

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { GoogleIcon } from '@/components/auth/google-icon'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { signInWithGoogle } from '@/lib/auth-actions'
import { normalizeFrequency, type BillingFrequency } from '@/lib/billing-period'
import { FREQUENCY_OPTIONS, FREQUENCY_PRICE_WORD } from '@/lib/onboarding-copy'
import { CURRENCY_SYMBOL } from '@/lib/currency'
import {
  EXPIRY_DAYS,
  markClaimPending,
  type DemoState,
} from '@/lib/try/demo-state'

function freqLabel(freq: BillingFrequency): string {
  return FREQUENCY_OPTIONS.find((o) => o.value === freq)?.label ?? freq
}

export function ClaimDialog(props: {
  open: boolean
  onOpenChange: (open: boolean) => void
  state: DemoState
  price: number
}) {
  const { state, price } = props
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!props.open) {
      setLoading(false)
      setError(null)
    }
  }, [props.open])

  const freq = normalizeFrequency(state.frequency)
  const priceWord = FREQUENCY_PRICE_WORD[freq] ?? FREQUENCY_PRICE_WORD.monthly
  const rateText = `${price} ${CURRENCY_SYMBOL} ${priceWord}`

  async function handleGoogle() {
    setError(null)
    setLoading(true)
    markClaimPending()
    const result = await signInWithGoogle()
    if (result?.error) {
      setError(result.error)
      setLoading(false)
    }
  }

  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-extrabold">احفظ حلقتك</DialogTitle>
          <DialogDescription className="leading-6">
            طلابك وإعداداتك هيتنقلوا زي ما هم — مش هتكتب حاجة تاني.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-lg bg-muted/40 p-3 text-sm space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">الطلاب</span>
              <span className="font-bold tabular-nums">{state.students.length} طالب</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">السعر</span>
              <span className="font-bold tabular-nums">{rateText}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">الجدول</span>
              <span className="font-bold">{freqLabel(freq)}</span>
            </div>
          </div>

          <ul className="space-y-2 text-sm">
            <li className="flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
              <span>بياناتك الحقيقية هتفضل زي ما هي، وتفتح حلقتك من أي جهاز.</span>
            </li>
            <li className="flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
              <span>كود انضمام لأولياء الأمور وإرسال الإيصالات والتنبيهات.</span>
            </li>
          </ul>

          <div className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900 leading-5">
            لو الإيميل ده عليه حساب بالفعل: نسجّل دخولك ونضيف الطلاب دول لحلقتك الحالية —
            من غير ما نغيّر بياناتك الموجودة.
          </div>

          <p className="text-xs text-muted-foreground leading-5">
            التجربة دي بتفضل على الجهاز ده لمدة {EXPIRY_DAYS} يوم. من غير حساب مش هتكون متاحة
            من جهاز تاني.
          </p>
        </div>

        <div className="space-y-3">
          {error ? (
            <p className="text-sm text-destructive text-center">{error}</p>
          ) : null}
          <Button
            type="button"
            data-testid="claim-google"
            onClick={handleGoogle}
            disabled={loading}
            className="w-full min-h-[52px] text-base font-extrabold gap-3"
          >
            <span className="w-7 h-7 rounded-full bg-white flex items-center justify-center shrink-0">
              <GoogleIcon />
            </span>
            {loading ? 'جاري التحويل…' : 'المتابعة باستخدام Google'}
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            أو{' '}
            <Link
              href="/auth/signup"
              onClick={() => markClaimPending()}
              className="font-bold text-primary underline-offset-2 hover:underline rounded-sm focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              أكمل بالبريد وكلمة السر
            </Link>
          </p>
        </div>
      </DialogContent>
    </Dialog>
  )
}
