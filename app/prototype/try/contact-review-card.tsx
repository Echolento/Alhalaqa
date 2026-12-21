'use client'

// PROTOTYPE — throwaway (branch: prototype/try-flow, issue #40).
// Review-before-saving card: issues sit at the top, save action stays above the
// names, and unnamed contacts can be named inline.

import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { reviewSummary, type ReviewItem } from './importing'

export function ContactReviewCard(props: {
  review: ReviewItem[]
  onToggle: (id: string) => void
  onRename: (id: string, value: string) => void
  onSave: () => void
}) {
  const { review } = props
  const { chosenCount, needNameCount, lockedCount, issueRows, cleanRows } = reviewSummary(review)

  const renderRow = (r: ReviewItem) => {
    const highlighted = r.locked || (r.needsName && !r.ok)
    return (
      <li
        key={r.id}
        className={cn(
          'flex items-start gap-3 px-3 py-2.5',
          highlighted && 'bg-amber-50/60',
        )}
      >
        <Checkbox
          checked={r.ok && r.checked}
          disabled={!r.ok}
          onCheckedChange={() => props.onToggle(r.id)}
          aria-label={r.name || r.showPhone || 'جهة اتصال'}
          className="mt-1"
        />
        <div className="min-w-0 flex-1 space-y-1">
          {r.needsName ? (
            <>
              <Input
                value={r.name}
                onChange={(e) => props.onRename(r.id, e.target.value)}
                placeholder="اكتب اسم الطالب"
                aria-label={r.showPhone ? `اسم الطالب ${r.showPhone}` : 'اسم الطالب'}
                data-testid={`review-name-${r.showPhone ?? 'nophone'}`}
                className="h-9 min-h-[40px] text-sm font-bold"
              />
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                {r.showPhone ? (
                  <span dir="ltr" className="text-xs text-muted-foreground tabular-nums">
                    {r.showPhone}
                  </span>
                ) : (
                  <span className="text-xs text-muted-foreground">بدون رقم</span>
                )}
                {r.reason ? (
                  <span className="text-xs font-bold text-amber-800">· {r.reason}</span>
                ) : null}
              </div>
            </>
          ) : (
            <>
              <p
                className={cn(
                  'font-bold text-sm truncate',
                  r.locked && 'text-muted-foreground',
                )}
              >
                {r.name || 'بدون اسم'}
              </p>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                {r.showPhone ? (
                  <span dir="ltr" className="text-xs text-muted-foreground tabular-nums">
                    {r.showPhone}
                  </span>
                ) : (
                  <span className="text-xs text-muted-foreground">بدون رقم</span>
                )}
                {r.locked && r.reason ? (
                  <span className="text-xs font-bold text-amber-800">· {r.reason}</span>
                ) : null}
              </div>
            </>
          )}
        </div>
      </li>
    )
  }

  return (
    <Card>
      <CardContent className="p-5 space-y-4">
        <div>
          <p className="font-bold">راجع طلابك</p>
          <p className="text-xs text-muted-foreground leading-5 mt-0.5">
            اللي عليه مشكلة أو من غير اسم في الأول فوق. شيل علامة عن أي حد مش عايزه،
            وسمّي اللي من غير اسم عشان يتضاف.
          </p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1.5 text-xs font-bold">
            <span className="text-emerald-700">{chosenCount} هيتضافوا</span>
            {needNameCount > 0 ? (
              <span className="text-amber-800">{needNameCount} محتاجين اسم</span>
            ) : null}
            {lockedCount > 0 ? (
              <span className="text-amber-800">{lockedCount} مش هيتضافوا</span>
            ) : null}
          </div>
        </div>

        <Button
          type="button"
          data-testid="save-contacts"
          onClick={props.onSave}
          disabled={chosenCount === 0}
          className="w-full min-h-[44px] font-bold"
        >
          <Plus className="w-4 h-4" />
          {chosenCount > 0
            ? `احفظ ${chosenCount} طالب وروح لحلقتك`
            : needNameCount > 0
              ? 'كمّل أسماء الطلاب الأول'
              : 'اختار طالب واحد على الأقل'}
        </Button>

        {issueRows.length > 0 ? (
          <div className="space-y-1.5">
            <p className="text-xs font-bold text-amber-800">
              محتاجين مراجعة ({issueRows.length})
            </p>
            <ul className="divide-y divide-border/70 rounded-lg bg-muted/40 max-h-72 overflow-auto">
              {issueRows.map(renderRow)}
            </ul>
          </div>
        ) : null}

        {cleanRows.length > 0 ? (
          <div className="space-y-1.5">
            <p className="text-xs font-bold text-muted-foreground">
              جاهزين للإضافة ({cleanRows.length})
            </p>
            <ul className="divide-y divide-border/70 rounded-lg bg-muted/40 max-h-72 overflow-auto">
              {cleanRows.map(renderRow)}
            </ul>
          </div>
        ) : null}
      </CardContent>
    </Card>
  )
}
