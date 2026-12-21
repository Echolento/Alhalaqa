'use client'

// PROTOTYPE — throwaway (branch: prototype/try-flow, issue #40).
// Sticky try-flow header: step nav + restart. Hides on scroll down and returns
// on scroll up (rAF-throttled, 6px threshold, reduced-motion aware).

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { ChevronLeft, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { Step } from './demo-state'

export function TryHeader(props: {
  step: Step
  setupValid: boolean
  onStep: (step: Step) => void
  onRestart: () => void
}) {
  const [headerHidden, setHeaderHidden] = useState(false)
  const lastScrollY = useRef(0)

  useEffect(() => {
    lastScrollY.current = window.scrollY
    let ticking = false
    const onScroll = () => {
      if (ticking) return
      ticking = true
      requestAnimationFrame(() => {
        const y = window.scrollY
        const delta = y - lastScrollY.current
        if (y <= 72) {
          setHeaderHidden(false)
          lastScrollY.current = y
        } else if (Math.abs(delta) > 6) {
          setHeaderHidden(delta > 0)
          lastScrollY.current = y
        }
        ticking = false
      })
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const { step, setupValid, onStep, onRestart } = props
  const setupDone = step !== 'setup'
  const studentsDone = step === 'progress'

  return (
    <header
      className={cn(
        'border-b border-border bg-background sticky top-0 z-40 transition-transform duration-200 ease-out motion-reduce:transition-none',
        headerHidden && '-translate-y-full',
      )}
    >
      <div className="container mx-auto px-4 md:px-6 py-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <Link
          href="/"
          className="order-1 shrink-0 rounded-md focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <Image
            src="/Logo.png"
            alt="الحلقة"
            width={48}
            height={48}
            className="h-12 w-12 object-contain block"
          />
        </Link>

        <nav
          className="order-3 w-full justify-center flex items-center gap-1 text-xs md:text-sm sm:order-2 sm:w-auto"
          aria-label="خطوات التجربة"
        >
          <StepChip
            n={1}
            label="الإعداد"
            active={step === 'setup'}
            done={setupDone}
            disabled={false}
            onClick={() => onStep('setup')}
          />
          <ChevronLeft className="w-4 h-4 text-muted-foreground shrink-0" aria-hidden />
          <StepChip
            n={2}
            label="الطلاب"
            active={step === 'students'}
            done={studentsDone}
            disabled={!setupValid}
            onClick={() => setupValid && onStep('students')}
          />
          <ChevronLeft className="w-4 h-4 text-muted-foreground shrink-0" aria-hidden />
          <StepChip
            n={3}
            label="الحلقة"
            active={step === 'progress'}
            done={false}
            disabled={!setupValid}
            onClick={() => setupValid && onStep('progress')}
          />
        </nav>

        <Button
          variant="ghost"
          onClick={() => {
            if (window.confirm('تبدأ من الأول؟ كل اللي في التجربة هيتمسح.')) onRestart()
          }}
          className="order-2 sm:order-3 min-h-[44px] px-2 sm:px-3 text-muted-foreground shrink-0"
          aria-label="ابدأ من جديد"
        >
          <RotateCcw className="w-4 h-4" />
          <span className="hidden sm:inline">ابدأ من جديد</span>
        </Button>
      </div>
    </header>
  )
}

function StepChip(props: {
  n: number
  label: string
  active: boolean
  done: boolean
  disabled: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={props.onClick}
      disabled={props.disabled}
      className={cn(
        'flex items-center gap-1.5 rounded-full px-2.5 py-1 font-bold transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
        props.active
          ? 'bg-primary text-primary-foreground'
          : props.done
            ? 'bg-primary/10 text-primary hover:bg-primary/15'
            : 'text-muted-foreground hover:bg-muted',
        props.disabled && 'opacity-50 cursor-not-allowed',
      )}
    >
      <span
        className={cn(
          'flex h-5 w-5 items-center justify-center rounded-full text-xs leading-none tabular-nums',
          props.active ? 'bg-primary-foreground/20' : 'bg-muted',
        )}
      >
        {props.n}
      </span>
      <span>{props.label}</span>
    </button>
  )
}
