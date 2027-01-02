import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { formatMonthLabelAr } from '@/lib/billing-period'

interface MonthPickerProps {
  monthKey: string
  prevHref: string
  /** Null at the current month: the forward arrow is disabled, never a link. */
  nextHref: string | null
  className?: string
}

/**
 * Month switcher shared by the dashboard and the students list.
 * Arrows are real links via Button asChild (no button-inside-anchor nesting),
 * and the disabled forward control is a real disabled button so taps can never
 * fall through to a link underneath.
 */
export function MonthPicker({ monthKey, prevHref, nextHref, className }: MonthPickerProps) {
  const label = formatMonthLabelAr(monthKey)
  return (
    <div
      data-testid="month-picker"
      className={cn(
        'flex items-center gap-1 rounded-lg border border-border bg-card p-1',
        className,
      )}
    >
      <Button asChild variant="ghost" size="icon" className="h-11 w-11">
        <Link href={prevHref} aria-label="الشهر السابق" data-testid="month-prev">
          <ChevronRight className="h-5 w-5" />
        </Link>
      </Button>
      <div
        data-testid="month-label"
        className="min-w-[8.5rem] flex-1 px-3 text-center text-sm font-semibold tabular-nums"
      >
        {label}
      </div>
      {nextHref ? (
        <Button asChild variant="ghost" size="icon" className="h-11 w-11">
          <Link href={nextHref} aria-label="الشهر التالي" data-testid="month-next">
            <ChevronLeft className="h-5 w-5" />
          </Link>
        </Button>
      ) : (
        <Button
          variant="ghost"
          size="icon"
          className="h-11 w-11"
          disabled
          aria-label="الشهر التالي"
          data-testid="month-next"
        >
          <ChevronLeft className="h-5 w-5" />
        </Button>
      )}
    </div>
  )
}
