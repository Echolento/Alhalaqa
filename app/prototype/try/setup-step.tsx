'use client'

// PROTOTYPE — throwaway (branch: prototype/try-flow, issue #40).
// Mini setup: only what is needed to compute a due (frequency, weekday, price).

import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import {
  FREQUENCY_CYCLE_WORD,
  FREQUENCY_OPTIONS,
  FREQUENCY_PRICE_WORD,
  ONBOARDING_COPY,
  WEEKDAY_OPTIONS,
  frequencyOptionLabel,
} from '@/lib/onboarding-copy'
import { normalizeFrequency, type BillingFrequency } from '@/lib/billing-period'
import type { DemoState } from './demo-state'

export function SetupStep(props: {
  state: DemoState
  patch: (p: Partial<DemoState>) => void
  price: number
  setupValid: boolean
  onNext: () => void
}) {
  const { state, patch } = props
  const freq = normalizeFrequency(state.frequency)
  const needsWeekday = freq !== 'monthly'
  const priceWord = FREQUENCY_PRICE_WORD[freq] ?? FREQUENCY_PRICE_WORD.monthly
  const cycleWord = FREQUENCY_CYCLE_WORD[freq] ?? FREQUENCY_CYCLE_WORD.monthly

  return (
    <section className="container mx-auto px-4 md:px-6 py-10 md:py-16">
      <div className="max-w-md mx-auto space-y-6">
        <div className="text-center space-y-1.5">
          <h1 className="text-2xl font-extrabold tracking-tight">{ONBOARDING_COPY.basicsTitle}</h1>
          <p className="text-muted-foreground text-sm leading-6">
            اللي محتاجينه بس عشان نحسب الاستحقاق. تقدر تعدّله بعدين.
          </p>
        </div>

        <Card>
          <CardContent className="p-6">
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault()
                if (props.setupValid) props.onNext()
              }}
            >
              <div className="space-y-2">
                <Label htmlFor="proto_frequency">{ONBOARDING_COPY.frequencyLabel}</Label>
                <select
                  id="proto_frequency"
                  data-testid="frequency-select"
                  value={state.frequency}
                  onChange={(e) => {
                    const next = e.target.value as BillingFrequency
                    patch({
                      frequency: next,
                      weekday: next === 'monthly' ? null : state.weekday,
                    })
                  }}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm min-h-[44px]"
                >
                  {FREQUENCY_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value} disabled={o.disabled}>
                      {frequencyOptionLabel(o)}
                    </option>
                  ))}
                </select>
              </div>

              {needsWeekday ? (
                <div className="space-y-2">
                  <Label htmlFor="proto_weekday">{ONBOARDING_COPY.weekdayLabel}</Label>
                  <select
                    id="proto_weekday"
                    data-testid="weekday-select"
                    required
                    value={state.weekday === null ? '' : String(state.weekday)}
                    onChange={(e) => {
                      const v = e.target.value
                      patch({ weekday: v === '' ? null : Number(v) })
                    }}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm min-h-[44px]"
                  >
                    <option value="" disabled>
                      اختر يوم الأسبوع
                    </option>
                    {WEEKDAY_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-muted-foreground leading-5">{ONBOARDING_COPY.weekdayHint}</p>
                </div>
              ) : null}

              <div className="space-y-2">
                <Label htmlFor="proto_price">
                  {ONBOARDING_COPY.priceLabel(priceWord as string)}
                </Label>
                <Input
                  id="proto_price"
                  data-testid="price-input"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  placeholder="0"
                  required
                  value={state.priceInput}
                  onChange={(e) => patch({ priceInput: e.target.value })}
                  className="min-h-[44px]"
                />
                <p className="text-xs text-muted-foreground leading-5">
                  {(ONBOARDING_COPY.priceHint as (w: string) => string)(cycleWord)}
                </p>
                <p className="text-xs text-muted-foreground leading-5">{ONBOARDING_COPY.firstBillNote}</p>
              </div>

              {state.priceInput.trim() !== '' && props.price <= 0 ? (
                <p className="text-sm text-destructive">اكتب سعر أكبر من صفر.</p>
              ) : null}

              <Button
                type="submit"
                className="w-full min-h-[44px] font-bold"
                disabled={!props.setupValid}
              >
                {ONBOARDING_COPY.basicsSubmit}
                <ArrowLeft className="w-4 h-4" />
              </Button>
            </form>
          </CardContent>
        </Card>

        <Link
          href="/"
          className="mx-auto flex w-fit items-center gap-1 rounded-md px-2 py-1 text-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          رجوع للرئيسية
        </Link>
      </div>
    </section>
  )
}
