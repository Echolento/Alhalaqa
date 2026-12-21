'use client'

// PROTOTYPE — throwaway (branch: prototype/try-flow, issue #40).
// Persistent claim CTA on the students step. Flat surface, one voice:
// neutral card, strong heading, a single large primary action.

import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function ClaimBanner(props: { onOpenClaim: () => void; text?: string }) {
  return (
    <section className="rounded-lg border bg-card p-4 md:p-5">
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="space-y-1 flex-1">
          <h2 className="text-xl md:text-2xl font-extrabold text-balance">احفظ حلقتك</h2>
          <p className="text-sm leading-6 text-muted-foreground text-pretty">
            {props.text ??
              'أنشئ حساب مجاني — الطلاب والإعدادات ينتقلوا زي ما هم، وتفتح حلقتك من أي جهاز.'}
          </p>
        </div>
        <Button
          type="button"
          onClick={props.onOpenClaim}
          className="shrink-0 min-h-[48px] px-6 text-base font-extrabold"
        >
          إنشاء حساب مجاناً
          <ArrowLeft className="w-4 h-4" />
        </Button>
      </div>
    </section>
  )
}
