'use client'

// Mounted on authenticated landing pages (/welcome, /dashboard). If the
// visitor started account creation from the try claim dialog and still has
// demo data in localStorage on this browser, import it into their account
// once, clear the demo, and land on the dashboard.

import { useEffect, useState } from 'react'
import {
  clearTryStorage,
  isClaimPending,
  readTryState,
} from '@/lib/try/demo-state'
import { claimTryDemo } from '@/lib/try-claim'

type ClaimResult = Awaited<ReturnType<typeof claimTryDemo>>

let inFlight: Promise<ClaimResult> | null = null

function runClaimOnce(): Promise<ClaimResult> {
  if (!inFlight) {
    const state = readTryState()
    if (!state) {
      clearTryStorage()
      inFlight = Promise.resolve({ success: true as const } as ClaimResult)
    } else {
      inFlight = claimTryDemo(state).finally(() => {
        inFlight = null
      })
    }
  }
  return inFlight
}

export function TryClaimBridge() {
  const [status, setStatus] = useState<'idle' | 'working' | 'error'>('idle')
  const [error, setError] = useState<string | null>(null)

  async function run() {
    if (!isClaimPending()) return
    setStatus('working')
    setError(null)
    try {
      const result = await runClaimOnce()
      if (result && 'error' in result && result.error) {
        setError(result.error || 'تعذر نقل الحلقة التجريبية — حاول مرة أخرى.')
        setStatus('error')
        return
      }
      clearTryStorage()
      window.location.replace('/dashboard?claimed=1')
    } catch {
      setError('تعذر نقل الحلقة التجريبية — حاول مرة أخرى.')
      setStatus('error')
    }
  }

  useEffect(() => {
    void run()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (status === 'idle') return null

  return (
    <div className="fixed inset-x-0 bottom-4 z-50 px-4">
      <div className="mx-auto max-w-md rounded-lg border border-border bg-card p-4 shadow-lg text-sm space-y-3">
        {status === 'working' ? (
          <p className="text-center leading-6">جاري نقل حلقتك لحسابك…</p>
        ) : (
          <>
            <p className="text-destructive leading-6">{error}</p>
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => {
                  clearTryStorage()
                  setStatus('idle')
                }}
                className="rounded-md px-3 py-1.5 text-xs font-bold text-muted-foreground hover:text-foreground"
              >
                تجاهل
              </button>
              <button
                type="button"
                onClick={() => void run()}
                className="rounded-md bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground"
              >
                حاول تاني
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
