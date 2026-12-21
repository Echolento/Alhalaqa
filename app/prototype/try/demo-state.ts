// PROTOTYPE — throwaway (branch: prototype/try-flow, issue #40).
// Shape + persistence of the try-before-signup demo state (sessionStorage only).

import { firstBillDate } from '@/lib/billing-next'
import { billingState } from '@/lib/billing-state'
import type { BillingFrequency } from '@/lib/billing-period'

export const STORAGE_KEY = 'alhalaqa:prototype:try:v1'
export const EXPIRY_DAYS = 14

export type Step = 'setup' | 'students' | 'progress'

export type DemoStudent = {
  id: string
  name: string
  phone: string | null
  monthly_price: number
  frequency: BillingFrequency
  next_due_date: string
  starts_on: string
}

export type DemoPayment = {
  studentId: string
  month: string
  paid: boolean
}

export type DemoState = {
  step: Step
  frequency: BillingFrequency
  weekday: number | null
  priceInput: string
  students: DemoStudent[]
  payments: DemoPayment[]
}

export function initialDemoState(): DemoState {
  return {
    step: 'setup',
    frequency: 'monthly',
    weekday: null,
    priceInput: '',
    students: [],
    payments: [],
  }
}

export function newDemoId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `s-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

export function normalizeName(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase()
}

export function makeDemoStudent(params: {
  name: string
  phone: string | null
  price: number
  frequency: BillingFrequency
  weekday: number | null
}): DemoStudent {
  const startsOn = firstBillDate(
    params.frequency,
    new Date(),
    params.frequency === 'monthly' ? null : params.weekday,
  )
  return {
    id: newDemoId(),
    name: params.name,
    phone: params.phone,
    monthly_price: params.price,
    frequency: params.frequency,
    starts_on: startsOn,
    next_due_date: startsOn,
  }
}

/** Real billingState row per demo student — the single derivation used by the
 * progress screen and the JSON state panel. */
export function computeRoster(state: DemoState, today: Date) {
  return state.students.map((s) => {
    const payments = state.payments
      .filter((p) => p.studentId === s.id && p.paid)
      .map((p) => ({ month: p.month, paid: p.paid }))
    const st = billingState({
      student: {
        frequency: s.frequency,
        next_due_date: s.next_due_date,
        starts_on: s.starts_on,
      },
      payments,
      today,
    })
    return { student: s, st }
  })
}

/** Reads the saved demo session (if any), else a fresh setup state. */
export function loadDemoState(): DemoState {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as { __prototype?: string; state?: DemoState }
      if (parsed?.__prototype === 'try-v1' && parsed.state) {
        const restored = { ...initialDemoState(), ...parsed.state }
        // Older runs saved an 'entry' step; the homepage is the entry now.
        if ((restored.step as string) === 'entry') restored.step = 'setup'
        return restored
      }
    }
  } catch {
    // ignore corrupt/unavailable storage — fall through to a fresh state
  }
  return initialDemoState()
}

export function saveDemoState(state: DemoState): void {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ __prototype: 'try-v1', state }))
  } catch {
    // ignore quota/unavailable
  }
}

export function clearDemoState(): void {
  try {
    sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    // ignore
  }
}
