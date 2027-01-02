'use client'

import { useState } from 'react'
import type { ChartPoint } from '@/lib/month-billing'
import { CURRENCY_SYMBOL } from '@/lib/currency'
import { cn } from '@/lib/utils'

const NUMBER = new Intl.NumberFormat('en-US')

function monthShort(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number)
  return new Intl.DateTimeFormat('ar-EG', {
    month: 'short',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(y, m - 1, 1)))
}

function monthFull(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number)
  return new Intl.DateTimeFormat('ar-EG', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(y, m - 1, 1)))
}

function money(amount: number): string {
  return `${NUMBER.format(amount)} ${CURRENCY_SYMBOL}`
}

/**
 * Six-month cash-collections chart. Hand-built columns (no chart dependency):
 * the active month is solid teal, the rest stay quiet. Tap, hover or keyboard
 * focus moves the readout — the active month starts on the selected month.
 */
export function CollectionsChart({ points }: { points: ChartPoint[] }) {
  const selectedIndex = Math.max(
    points.findIndex((p) => p.selected),
    0,
  )
  const [active, setActive] = useState(selectedIndex)
  const current = points[Math.min(active, points.length - 1)]
  const max = Math.max(...points.map((p) => p.amount), 0)
  const hasAny = max > 0

  // No money in the window yet: the chart simply does not exist. No empty
  // axes, no placeholder box — it appears the moment a month has a payment.
  if (points.length === 0 || !hasAny) return null

  return (
    <section
      data-testid="collections-chart"
      className="rounded-lg border border-border bg-card p-4 md:p-6"
      aria-label="التحصيل خلال آخر ستة أشهر"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-card-foreground">التحصيل خلال آخر 6 أشهر</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            المبالغ المستلمة فعليًا في كل شهر ميلادي
          </p>
        </div>
        <div className="text-start sm:text-end">
          <div className="text-xs text-muted-foreground">{monthFull(current.monthKey)}</div>
          <div
            data-testid="chart-readout"
            className="mt-0.5 text-xl font-semibold tabular-nums text-card-foreground"
          >
            {money(current.amount)}
          </div>
        </div>
      </div>

      <div className="mt-5">
        <div className="flex h-40 items-end gap-2 border-b border-border sm:h-48 sm:gap-4">
          {points.map((point, index) => {
            const isActive = index === active
            const height = max > 0 ? (point.amount / max) * 100 : 0
            const label = `${monthFull(point.monthKey)}: ${money(point.amount)}`
            return (
              <button
                key={point.monthKey}
                type="button"
                onClick={() => setActive(index)}
                onMouseEnter={() => setActive(index)}
                onFocus={() => setActive(index)}
                aria-label={label}
                aria-pressed={isActive}
                className="group flex h-full flex-1 cursor-pointer flex-col items-stretch justify-end rounded-t-md outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
              >
                {point.amount > 0 ? (
                  <span
                    style={{ height: `${Math.max(height, 4)}%` }}
                    className={cn(
                      'mx-auto w-full max-w-10 rounded-t-md transition-colors duration-200',
                      isActive ? 'bg-primary' : 'bg-primary/25 group-hover:bg-primary/45',
                    )}
                  />
                ) : (
                  <span
                    className={cn(
                      'mx-auto h-[3px] w-full max-w-10 rounded-full transition-colors duration-200',
                      isActive ? 'bg-primary/70' : 'bg-border group-hover:bg-primary/40',
                    )}
                  />
                )}
              </button>
            )
          })}
        </div>
        <div className="mt-2 flex gap-2 sm:gap-4">
          {points.map((point, index) => {
            const isActive = index === active
            return (
              <button
                key={point.monthKey}
                type="button"
                tabIndex={-1}
                onClick={() => setActive(index)}
                className={cn(
                  'flex-1 cursor-pointer truncate rounded px-0.5 py-1 text-center text-xs transition-colors',
                  isActive
                    ? 'font-semibold text-foreground'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {monthShort(point.monthKey)}
              </button>
            )
          })}
        </div>
      </div>
    </section>
  )
}
