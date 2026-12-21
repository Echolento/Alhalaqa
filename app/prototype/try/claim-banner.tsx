'use client'

// PROTOTYPE — throwaway (branch: prototype/try-flow, issue #40).
// Dominant persistent claim CTA shown on the students and progress steps.
// The colorful teal banner is a deliberate, pinned choice from feedback.

import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function ClaimBanner(props: { onOpenClaim: () => void; text?: string }) {
  return (
    <section className="relative overflow-hidden rounded-2xl bg-primary text-primary-foreground p-5 md:p-6 shadow-lg">
      <div
        aria-hidden
        className="pointer-events-none absolute -left-12 -top-20 h-48 w-48 rounded-full bg-white/10"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-24 -right-10 h-40 w-40 rounded-full bg-black/10"
      />
      <div className="relative flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="space-y-1 flex-1">
          <h2 className="text-xl md:text-2xl font-extrabold text-balance">احفظ حلقتك</h2>
          <p className="text-sm leading-6 text-primary-foreground/85 text-pretty">
            {props.text ??
              'أنشئ حساب مجاني — الطلاب والإعدادات ينتقلوا زي ما هم، وتفتح حلقتك من أي جهاز.'}
          </p>
        </div>
        <Button
          type="button"
          onClick={props.onOpenClaim}
          className="shrink-0 min-h-[48px] px-6 text-base font-extrabold bg-white text-primary hover:bg-white/90 shadow-md"
        >
          إنشاء حساب مجاناً
          <ArrowLeft className="w-4 h-4" />
        </Button>
      </div>
    </section>
  )
}
