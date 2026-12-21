'use client'

// PROTOTYPE — throwaway (branch: prototype/try-flow, issue #40).
// Try-before-signup flow orchestrator.
// - Entry point is the app's real homepage (/): its "جرّب بحلقتي" CTA opens
//   this route, which starts at the mini setup step.
// - State: sessionStorage only, no Supabase, no auth, no server actions.
// - Billing: imports the real lib/billing-state.ts (parity by construction).
// Deliberate prototype shortcuts:
//   - No proof/pending state (only paid / unpaid / awaiting_start).
//   - "تحديد كمدفوع" is allowed on awaiting_start rows so the state machine can
//     be exercised on monthly defaults (real dashboard hides that button there).
//   - Claim flow is a stub; nothing is created.

import { useEffect, useMemo, useState } from 'react'
import { billingState } from '@/lib/billing-state'
import { detectDeviceEnv, type DeviceEnv } from '@/lib/prototype/device'
import {
  clearDemoState,
  computeRoster,
  initialDemoState,
  loadDemoState,
  saveDemoState,
  type DemoState,
} from './demo-state'
import { prepareSingleStudent } from './importing'
import { ClaimDialog } from './claim-dialog'
import { ProgressStep } from './progress-step'
import { SetupStep } from './setup-step'
import { StudentsStep } from './students-step'
import { TryHeader } from './try-header'

export function TryPrototype() {
  const [state, setState] = useState<DemoState | null>(null)
  const [claimOpen, setClaimOpen] = useState(false)
  const [env, setEnv] = useState<DeviceEnv | null>(null)

  useEffect(() => {
    setEnv(detectDeviceEnv())
    setState(loadDemoState())
  }, [])

  // Persist on every change (the "survives reload" stand-in).
  useEffect(() => {
    if (state) saveDemoState(state)
  }, [state])

  const patch = (p: Partial<DemoState>) => {
    setState((prev) => (prev ? { ...prev, ...p } : prev))
  }

  const restart = () => {
    clearDemoState()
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
      {/* Prototype ribbon */}
      <div className="bg-amber-100 text-amber-900 text-xs font-bold text-center py-1.5 px-3 border-b border-amber-200">
        نسخة تجريبية — البيانات محفوظة على الجهاز ده بس · مش جزء من التطبيق
      </div>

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

      {/* Surface state (prototype rule: show what changed) */}
      <details className="container mx-auto px-4 md:px-6 pb-6 text-xs text-muted-foreground">
        <summary className="cursor-pointer select-none py-2">
          حالة النموذج (JSON) — للمراجعة بس
        </summary>
        <pre
          dir="ltr"
          className="mt-2 max-h-72 overflow-auto rounded-lg border bg-muted/40 p-3 text-xs leading-relaxed"
        >
          {JSON.stringify(
            {
              step: state.step,
              frequency: state.frequency,
              weekday: state.weekday,
              price,
              students: state.students,
              payments: state.payments,
              computed: computeRoster(state, today).map(({ student: s, st }) => ({
                name: s.name,
                paymentState: st.paymentState,
                cycleKey: st.cycleKey,
                dueISO: st.dueISO,
                isPaidForPeriod: st.isPaidForPeriod,
                daysOverdue: st.daysOverdue,
              })),
            },
            null,
            2,
          )}
        </pre>
      </details>
    </div>
  )
}
