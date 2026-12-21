import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, waitFor } from '@testing-library/react'
import {
  TRY_PENDING_CLAIM_KEY,
  TRY_STATE_KEY,
  initialDemoState,
} from '@/lib/try/demo-state'

const claimTryDemo = vi.fn()

vi.mock('@/lib/try-claim', () => ({
  claimTryDemo: (...args: unknown[]) => claimTryDemo(...args),
}))

import { TryClaimBridge } from '@/components/try/claim-bridge'

describe('TryClaimBridge', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
  })

  it('does nothing when no claim is pending', async () => {
    render(<TryClaimBridge />)
    await new Promise((r) => setTimeout(r, 20))
    expect(claimTryDemo).not.toHaveBeenCalled()
  })

  it('imports pending demo state, clears storage, and redirects', async () => {
    const state = { ...initialDemoState(), priceInput: '250' }
    localStorage.setItem(TRY_STATE_KEY, JSON.stringify({ __try: 'v1', savedAt: Date.now(), state }))
    localStorage.setItem(TRY_PENDING_CLAIM_KEY, String(Date.now()))
    claimTryDemo.mockResolvedValue({ success: true, imported: 2, skipped: 0 })
    const replace = vi.fn()
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { ...window.location, replace },
    })

    render(<TryClaimBridge />)
    await waitFor(() => expect(claimTryDemo).toHaveBeenCalledTimes(1))
    expect(claimTryDemo).toHaveBeenCalledWith(state)
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/dashboard?claimed=1'))
    expect(localStorage.getItem(TRY_STATE_KEY)).toBeNull()
    expect(localStorage.getItem(TRY_PENDING_CLAIM_KEY)).toBeNull()
  })

  it('keeps demo data and shows retry UI on failure', async () => {
    const state = { ...initialDemoState(), priceInput: '250' }
    localStorage.setItem(TRY_STATE_KEY, JSON.stringify({ __try: 'v1', savedAt: Date.now(), state }))
    localStorage.setItem(TRY_PENDING_CLAIM_KEY, String(Date.now()))
    claimTryDemo.mockResolvedValue({ error: 'تعذر' })

    const { findByText } = render(<TryClaimBridge />)
    expect(await findByText('تعذر')).toBeInTheDocument()
    expect(localStorage.getItem(TRY_STATE_KEY)).not.toBeNull()
  })
})
