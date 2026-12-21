import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import {
  EXPIRY_DAYS,
  TRY_PENDING_CLAIM_KEY,
  TRY_STATE_KEY,
  clearTryStorage,
  isClaimPending,
  loadTryState,
  markClaimPending,
  readTryState,
  saveTryState,
  initialDemoState,
} from '@/lib/try/demo-state'

function makeState() {
  return {
    ...initialDemoState(),
    priceInput: '250',
    students: [
      {
        id: 's1',
        name: 'أحمد',
        phone: '+201012345678',
        monthly_price: 250,
        frequency: 'monthly' as const,
        starts_on: '2027-01-01',
        next_due_date: '2027-01-01',
      },
    ],
  }
}

describe('try demo state (localStorage)', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.useRealTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('round-trips state and metadata', () => {
    const state = makeState()
    saveTryState(state)
    expect(readTryState()).toEqual(state)
    expect(loadTryState()).toEqual(state)
  })

  it('returns initial state when nothing is stored', () => {
    expect(readTryState()).toBeNull()
    expect(loadTryState()).toEqual(initialDemoState())
  })

  it('expires stored demo state after EXPIRY_DAYS', () => {
    const state = makeState()
    saveTryState(state)
    const later = Date.now() + EXPIRY_DAYS * 24 * 60 * 60 * 1000 + 1000
    vi.spyOn(Date, 'now').mockReturnValue(later)
    expect(readTryState()).toBeNull()
    expect(localStorage.getItem(TRY_STATE_KEY)).toBeNull()
  })

  it('tracks pending claim intent and expires it too', () => {
    markClaimPending()
    expect(isClaimPending()).toBe(true)
    clearTryStorage()
    expect(isClaimPending()).toBe(false)
    expect(localStorage.getItem(TRY_PENDING_CLAIM_KEY)).toBeNull()
  })
})
