'use client'

// Try-before-signup flow.
// - Entry point is the homepage (/) "جرّب بحلقتي" CTA → /try (mini setup).
// - Demo state lives in localStorage until claimed; claiming hands off to the
//   existing auth pages and the claim bridge imports everything on return.
// - Billing uses the real lib/billing-state.ts (parity by construction).
// Deliberate shortcuts:
//   - No proof/pending state (only paid / unpaid / awaiting_start).
//   - "تحديد كمدفوع" is allowed on awaiting_start rows so the state machine can
//     be exercised on monthly defaults (real dashboard hides that button there).

import { useEffect, useMemo, useState } from 'react'
import { billingState } from '@/lib/billing-state'
import { detectDeviceEnv, type DeviceEnv } from '@/lib/try/device'
import {
  clearTryStorage,
  initialDemoState,
  loadTryState,
  saveTryState,
  type DemoState,
} from '@/lib/try/demo-state'
import { prepareSingleStudent } from '@/lib/try/importing'
import { ClaimDialog } from './claim-dialog'
import { ProgressStep } from './progress-step'
import { SetupStep } from './setup-step'
import { StudentsStep } from './students-step'
import { TryHeader } from './try-header'

export function TryFlow() {
  const [state, setState] = useState<DemoState | null>(null)
  const [claimOpen, setClaimOpen] = useState(false)
  const [env, setEnv] = useState<DeviceEnv | null>(null)

  useEffect(() => {
    setEnv(detectDeviceEnv())
    setState(loadTryState())
  }, [])

  // Persist on every change (survives reloads, expires after 14 days).
  useEffect(() => {
    if (state) saveTryState(state)
  }, [state])

  const patch = (p: Partial<DemoState>) => {
    setState((prev) => (prev ? { ...prev, ...p } : prev))
  }

  const restart = () => {
    clearTryStorage()
    setState(initialDemoState())
    setClaimOpen(false)
  }

  const today = useMemo(() => new Date(), [])

  if (!state) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-sm text-muted-foreground">جاري التحميل…</p>
      </div>
    )
  }

  const price = Number(state.priceInput) || 0
  const setupValid = price > 0 && (state.frequency === 'monthly' || state.weekday !== null)

  const addStudentFromInput = (name: string, phoneRaw: string): { error?: string } => {
    const result = prepareSingleStudent({
      name,
      phoneRaw,
      existing: state.students,
      price,
      frequency: state.frequency,
      weekday: state.weekday,
    })
    if ('error' in result) return result
    patch({ students: [...state.students, result.student] })
    return {}
  }

  const removeStudent = (id: string) => {
    patch({
      students: state.students.filter((s) => s.id !== id),
      payments: state.payments.filter((p) => p.studentId !== id),
    })
  }

  const togglePaid = (studentId: string) => {
    setState((prev) => {
      if (!prev) return prev
      const s = prev.students.find((x) => x.id === studentId)
      if (!s) return prev
      const paymentsFor = prev.payments
        .filter((p) => p.studentId === studentId && p.paid)
        .map((p) => ({ month: p.month, paid: p.paid }))
      const st = billingState({
        student: {
          frequency: s.frequency,
          next_due_date: s.next_due_date,
          starts_on: s.starts_on,
        },
        payments: paymentsFor,
        today: new Date(),
      })
      if (st.paymentState === 'paid' && st.paidCycleKey) {
        return {
          ...prev,
          payments: prev.payments.filter(
            (p) => !(p.studentId === studentId && p.month === st.paidCycleKey),
          ),
        }
      }
      return {
        ...prev,
        payments: [...prev.payments, { studentId, month: st.cycleKey, paid: true }],
      }
    })
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <TryHeader
        step={state.step}
        setupValid={setupValid}
        onStep={(step) => patch({ step })}
        onRestart={restart}
      />

      <main className="flex-1">
        {state.step === 'setup' && (
          <SetupStep
            state={state}
            patch={patch}
            price={price}
            setupValid={setupValid}
            onNext={() => patch({ step: 'students' })}
          />
        )}

        {state.step === 'students' && (
          <StudentsStep
            env={env}
            state={state}
            price={price}
            patch={patch}
            onAddStudent={addStudentFromInput}
            onRemoveStudent={removeStudent}
            onOpenClaim={() => setClaimOpen(true)}
            onBack={() => patch({ step: 'setup' })}
            onNext={() => patch({ step: 'progress' })}
          />
        )}

        {state.step === 'progress' && (
          <ProgressStep
            state={state}
            today={today}
            onTogglePaid={togglePaid}
            onOpenClaim={() => setClaimOpen(true)}
            onAddStudents={() => patch({ step: 'students' })}
            onBack={() => patch({ step: 'students' })}
          />
        )}
      </main>

      <ClaimDialog open={claimOpen} onOpenChange={setClaimOpen} state={state} price={price} />
    </div>
  )
}
