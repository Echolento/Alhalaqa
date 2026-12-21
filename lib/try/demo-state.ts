// Try-before-signup demo state: localStorage only (no server rows until claim).
// Shape + persistence + claim-intent flags shared by the try flow and claim bridge.

import { firstBillDate } from '@/lib/billing-next'
import { billingState } from '@/lib/billing-state'
import type { BillingFrequency } from '@/lib/billing-period'

export const TRY_STATE_KEY = 'alhalaqa:try:v1'
export const TRY_PENDING_CLAIM_KEY = 'alhalaqa:try:claim-pending:v1'
export const EXPIRY_DAYS = 14
const EXPIRY_MS = EXPIRY_DAYS * 24 * 60 * 60 * 1000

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

/** Real billingState row per demo student — derivation shared by progress + JSON views. */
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

type StoredEnvelope = {
  __try?: string
  savedAt?: number
  state?: DemoState
}

function storageAvailable(): boolean {
  return typeof window !== 'undefined' && !!window.localStorage
}

/** Reads the persisted demo state, expiring it after EXPIRY_DAYS. */
export function readTryState(): DemoState | null {
  if (!storageAvailable()) return null
  try {
    const raw = localStorage.getItem(TRY_STATE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as StoredEnvelope
    if (parsed?.__try !== 'v1' || !parsed.state) return null
    if (typeof parsed.savedAt !== 'number' || Date.now() - parsed.savedAt > EXPIRY_MS) {
      localStorage.removeItem(TRY_STATE_KEY)
      return null
    }
    return { ...initialDemoState(), ...parsed.state }
  } catch {
    return null
  }
}

export function loadTryState(): DemoState {
  return readTryState() ?? initialDemoState()
}

export function saveTryState(state: DemoState): void {
  if (!storageAvailable()) return
  try {
    localStorage.setItem(
      TRY_STATE_KEY,
      JSON.stringify({ __try: 'v1', savedAt: Date.now(), state }),
    )
  } catch {
    // ignore quota/unavailable
  }
}

export function clearTryState(): void {
  if (!storageAvailable()) return
  try {
    localStorage.removeItem(TRY_STATE_KEY)
  } catch {
    // ignore
  }
}

/** Marks that the visitor started account creation from the claim dialog. */
export function markClaimPending(): void {
  if (!storageAvailable()) return
  try {
    localStorage.setItem(TRY_PENDING_CLAIM_KEY, String(Date.now()))
  } catch {
    // ignore
  }
}

export function isClaimPending(): boolean {
  if (!storageAvailable()) return false
  try {
    const raw = localStorage.getItem(TRY_PENDING_CLAIM_KEY)
    if (!raw) return false
    const at = Number(raw)
    if (!Number.isFinite(at) || Date.now() - at > EXPIRY_MS) {
      localStorage.removeItem(TRY_PENDING_CLAIM_KEY)
      return false
    }
    return true
  } catch {
    return false
  }
}

export function clearClaimPending(): void {
  if (!storageAvailable()) return
  try {
    localStorage.removeItem(TRY_PENDING_CLAIM_KEY)
  } catch {
    // ignore
  }
}

/** Clears both the demo data and any pending claim intent. */
export function clearTryStorage(): void {
  clearTryState()
  clearClaimPending()
}
