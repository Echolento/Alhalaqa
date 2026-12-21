'use client'

// PROTOTYPE — throwaway (branch: prototype/try-flow, issue #40).
// Full try-before-signup flow in one self-contained client file.
// - State: sessionStorage only, no Supabase, no auth, no server actions.
// - Billing: imports the real lib/billing-state.ts (parity by construction).
// - Decisions baked in for feedback:
//     Q1 dedicated /try screen · Q2 mark-paid in demo · Q3 session at Try click
//     (emulated by writing state on entry) · Q4 no teacher name ·
//     Q5 append-only claim copy · Q6 14-day expiry copy.
// Deliberate prototype shortcuts:
//   - No proof/pending state (only paid / unpaid / awaiting_start).
//   - "تحديد كمدفوع" is allowed on awaiting_start rows so the state machine can
//     be exercised on monthly defaults (real dashboard hides that button there).
//   - Claim button is a stub; nothing is created.

import { useEffect, useMemo, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Lock,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Undo2,
} from 'lucide-react'
import { billingState } from '@/lib/billing-state'
import { firstBillDate, formatDueDateAr } from '@/lib/billing-next'
import { normalizeFrequency, type BillingFrequency } from '@/lib/billing-period'
import { formatPhoneNumber, isValidPhoneNumber } from '@/lib/phone-utils'
import { CURRENCY_SYMBOL } from '@/lib/currency'
import {
  FREQUENCY_CYCLE_WORD,
  FREQUENCY_OPTIONS,
  FREQUENCY_PRICE_WORD,
  ONBOARDING_COPY,
  WEEKDAY_OPTIONS,
  frequencyOptionLabel,
} from '@/lib/onboarding-copy'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

const STORAGE_KEY = 'alhalaqa:prototype:try:v1'
const EXPIRY_DAYS = 14

type Step = 'entry' | 'setup' | 'students' | 'progress'

type DemoStudent = {
  id: string
  name: string
  phone: string | null
  monthly_price: number
  frequency: BillingFrequency
  next_due_date: string
  starts_on: string
}

type DemoPayment = {
  studentId: string
  month: string
  paid: boolean
}

type DemoState = {
  step: Step
  frequency: BillingFrequency
  weekday: number | null
  priceInput: string
  students: DemoStudent[]
  payments: DemoPayment[]
}

function initialState(): DemoState {
  return {
    step: 'entry',
    frequency: 'monthly',
    weekday: null,
    priceInput: '',
    students: [],
    payments: [],
  }
}

function newId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `s-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

function normName(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase()
}

function freqLabel(freq: BillingFrequency): string {
  return FREQUENCY_OPTIONS.find((o) => o.value === freq)?.label ?? freq
}

// ---------- Import parsing (paste list) ----------

type ParsedRow = {
  line: number
  raw: string
  name: string
  phone: string | null
  ok: boolean
  reason?: string
}

function parsePaste(
  raw: string,
  existing: DemoStudent[],
): { rows: ParsedRow[]; skippedBlank: number; validCount: number } {
  const rows: ParsedRow[] = []
  let skippedBlank = 0

  const seenPhones = new Set<string>()
  const seenNameOnly = new Set<string>()
  for (const s of existing) {
    if (s.phone) seenPhones.add(s.phone)
    else seenNameOnly.add(normName(s.name))
  }

  const lines = raw.split(/\r?\n/)
  lines.forEach((line, i) => {
    const lineNo = i + 1
    const trimmed = line.trim()
    if (!trimmed) {
      skippedBlank++
      return
    }

    // Split on first ASCII comma, Arabic comma, or tab.
    const m = trimmed.match(/^([^,\t،]+)(?:[,\t،](.*))?$/)
    const name = (m?.[1] ?? '').trim().replace(/\s+/g, ' ')
    const rest = (m?.[2] ?? '').trim()

    if (!name) {
      rows.push({ line: lineNo, raw: trimmed, name: '', phone: null, ok: false, reason: 'الاسم فاضي' })
      return
    }

    if (rest) {
      const formatted = formatPhoneNumber(rest.replace(/\s+/g, ''))
      if (!isValidPhoneNumber(formatted)) {
        rows.push({
          line: lineNo,
          raw: trimmed,
          name,
          phone: null,
          ok: false,
          reason: 'رقم الموبايل مش واضح',
        })
        return
      }
      if (seenPhones.has(formatted)) {
        rows.push({ line: lineNo, raw: trimmed, name, phone: formatted, ok: false, reason: 'الرقم مكرر' })
        return
      }
      seenPhones.add(formatted)
      rows.push({ line: lineNo, raw: trimmed, name, phone: formatted, ok: true })
      return
    }

    const key = normName(name)
    if (seenNameOnly.has(key)) {
      rows.push({ line: lineNo, raw: trimmed, name, phone: null, ok: false, reason: 'الاسم مكرر' })
      return
    }
    seenNameOnly.add(key)
    rows.push({ line: lineNo, raw: trimmed, name, phone: null, ok: true })
  })

  return { rows, skippedBlank, validCount: rows.filter((r) => r.ok).length }
}

// ---------- Root ----------

export function TryPrototype() {
  const [state, setState] = useState<DemoState | null>(null)
  const [claimOpen, setClaimOpen] = useState(false)

  // Load from sessionStorage after mount (SSR-safe).
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as { __prototype?: string; state?: DemoState }
        if (parsed?.__prototype === 'try-v1' && parsed.state) {
          setState({ ...initialState(), ...parsed.state })
          return
        }
      }
    } catch {
      // ignore corrupt storage — fall through to a fresh state
    }
    setState(initialState())
  }, [])

  // Persist on every change (this is the "cookie survives reload" stand-in).
  useEffect(() => {
    if (!state) return
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ __prototype: 'try-v1', state }))
    } catch {
      // ignore quota/unavailable
    }
  }, [state])

  const patch = (p: Partial<DemoState>) => {
    setState((prev) => (prev ? { ...prev, ...p } : prev))
  }

  const restart = () => {
    try {
      sessionStorage.removeItem(STORAGE_KEY)
    } catch {
      // ignore
    }
    setState(initialState())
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
    const cleanName = name.trim().replace(/\s+/g, ' ')
    if (!cleanName) return { error: 'اكتب اسم الطالب' }

    let phone: string | null = null
    if (phoneRaw.trim()) {
      const formatted = formatPhoneNumber(phoneRaw.replace(/\s+/g, ''))
      if (!isValidPhoneNumber(formatted)) return { error: 'رقم الموبايل مش واضح' }
      if (state.students.some((s) => s.phone === formatted)) {
        return { error: 'الرقم ده مضاف بالفعل' }
      }
      phone = formatted
    } else if (state.students.some((s) => !s.phone && normName(s.name) === normName(cleanName))) {
      return { error: 'الاسم ده مضاف بالفعل' }
    }

    const startsOn = firstBillDate(
      state.frequency,
      new Date(),
      state.frequency === 'monthly' ? null : state.weekday,
    )
    const student: DemoStudent = {
      id: newId(),
      name: cleanName,
      phone,
      monthly_price: price,
      frequency: state.frequency,
      starts_on: startsOn,
      next_due_date: startsOn,
    }
    patch({ students: [...state.students, student] })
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

  const canGoSetup = state.step !== 'entry'
  const canGoStudents = setupValid
  const canGoProgress = setupValid

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Prototype ribbon */}
      <div className="bg-amber-100 text-amber-900 text-xs font-bold text-center py-1.5 px-3 border-b border-amber-200">
        نموذج تجريبي — PROTOTYPE · بيانات على الجهاز ده بس · مش جزء من التطبيق
      </div>

      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-40">
        <div className="container mx-auto px-4 md:px-6 py-3 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <span className="w-11 h-11 bg-card/50 border border-border rounded-xl flex items-center justify-center p-1">
              <Image src="/Logo.png" alt="الحلقة" width={36} height={36} className="object-contain" />
            </span>
            <span className="font-extrabold text-lg">الحلقة</span>
          </Link>

          {state.step !== 'entry' ? (
            <nav className="flex items-center gap-1 text-xs md:text-sm" aria-label="خطوات التجربة">
              <StepChip
                n={1}
                label="الإعداد"
                active={state.step === 'setup'}
                done={canGoSetup && state.step !== 'setup'}
                disabled={!canGoSetup}
                onClick={() => canGoSetup && patch({ step: 'setup' })}
              />
              <span className="text-muted-foreground/50">←</span>
              <StepChip
                n={2}
                label="الطلاب"
                active={state.step === 'students'}
                done={canGoStudents && state.step === 'progress'}
                disabled={!canGoStudents}
                onClick={() => canGoStudents && patch({ step: 'students' })}
              />
              <span className="text-muted-foreground/50">←</span>
              <StepChip
                n={3}
                label="الحلقة"
                active={state.step === 'progress'}
                done={false}
                disabled={!canGoProgress}
                onClick={() => canGoProgress && patch({ step: 'progress' })}
              />
            </nav>
          ) : (
            <div className="flex items-center gap-2">
              <Button asChild variant="ghost" className="hidden sm:inline-flex">
                <Link href="/auth/login">تسجيل الدخول</Link>
              </Button>
              <Button asChild>
                <Link href="/auth/signup">إنشاء حساب</Link>
              </Button>
            </div>
          )}

          {state.step !== 'entry' ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                if (window.confirm('تبدأ من الأول؟ كل اللي في التجربة هيتمسح.')) restart()
              }}
              className="text-muted-foreground shrink-0"
            >
              <RotateCcw className="w-4 h-4" />
              <span className="hidden sm:inline">ابدأ من جديد</span>
            </Button>
          ) : null}
        </div>
      </header>

      <main className="flex-1">
        {state.step === 'entry' && <EntryStep onStart={() => patch({ step: 'setup' })} />}

        {state.step === 'setup' && (
          <SetupStep
            state={state}
            patch={patch}
            price={price}
            setupValid={setupValid}
            onBack={() => patch({ step: 'entry' })}
            onNext={() => patch({ step: 'students' })}
          />
        )}

        {state.step === 'students' && (
          <StudentsStep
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

      <ClaimDialog
        open={claimOpen}
        onOpenChange={setClaimOpen}
        state={state}
        price={price}
      />

      {/* Surface state (prototype rule: show what changed) */}
      <details className="container mx-auto px-4 md:px-6 pb-6 text-xs text-muted-foreground">
        <summary className="cursor-pointer select-none py-2">
          حالة النموذج (JSON) — للمراجعة بس
        </summary>
        <pre
          dir="ltr"
          className="mt-2 max-h-72 overflow-auto rounded-lg border bg-muted/40 p-3 text-[11px] leading-relaxed"
        >
          {JSON.stringify(
            {
              step: state.step,
              frequency: state.frequency,
              weekday: state.weekday,
              price,
              students: state.students,
              payments: state.payments,
              computed: state.students.map((s) => {
                const paymentsFor = state.payments
                  .filter((p) => p.studentId === s.id && p.paid)
                  .map((p) => ({ month: p.month, paid: p.paid }))
                const st = billingState({
                  student: {
                    frequency: s.frequency,
                    next_due_date: s.next_due_date,
                    starts_on: s.starts_on,
                  },
                  payments: paymentsFor,
                  today,
                })
                return {
                  name: s.name,
                  paymentState: st.paymentState,
                  cycleKey: st.cycleKey,
                  dueISO: st.dueISO,
                  isPaidForPeriod: st.isPaidForPeriod,
                  daysOverdue: st.daysOverdue,
                }
              }),
            },
            null,
            2,
          )}
        </pre>
      </details>
    </div>
  )
}

// ---------- Header step chip ----------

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
        'flex items-center gap-1.5 rounded-full px-2.5 py-1 font-bold transition-colors',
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
          'flex h-5 w-5 items-center justify-center rounded-full text-[10px]',
          props.active ? 'bg-primary-foreground/20' : 'bg-muted',
        )}
      >
        {props.n}
      </span>
      <span>{props.label}</span>
    </button>
  )
}

// ---------- Claim banner ----------

function ClaimBanner(props: { onOpenClaim: () => void; text?: string }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3">
      <p className="text-sm flex-1 leading-6">
        {props.text ?? 'تجربة محفوظة على الجهاز ده بس — أنشئ حساب تحتفظ بحلقتك وتفتحها من أي جهاز.'}
      </p>
      <Button onClick={props.onOpenClaim} className="shrink-0 min-h-[44px]">
        احفظ حلقتك
      </Button>
    </div>
  )
}

// ---------- Step 1: Entry ----------

function EntryStep(props: { onStart: () => void }) {
  return (
    <section className="container mx-auto px-6 py-14 md:py-24">
      <div className="max-w-2xl mx-auto text-center space-y-6">
        <Badge variant="secondary" className="bg-primary/10 text-primary border-transparent px-3 py-1">
          تجربة بدون حساب
        </Badge>
        <h1 className="text-4xl md:text-5xl font-bold leading-tight text-balance">
          جرّب الحلقة <span className="text-primary">بطلابك الحقيقيين</span>
        </h1>
        <p className="text-lg text-muted-foreground max-w-xl mx-auto leading-8 text-pretty">
          سجّل طلابك، وشوف مستحقاتك بالأرقام الحقيقية — قبل ما تعمل حساب.
          كل اللي تكتبه هنا ينتقل معاك لما تسجّل.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Button size="lg" className="text-lg px-8 min-h-[52px]" onClick={props.onStart}>
            جرّب بحلقتي
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <Button asChild variant="outline" size="lg" className="text-lg px-6 bg-transparent min-h-[52px]">
            <Link href="/auth/signup">إنشاء حساب جديد</Link>
          </Button>
        </div>
        <p className="text-xs text-muted-foreground pt-2">
          عندك حساب بالفعل؟{' '}
          <Link href="/auth/login" className="text-primary hover:underline font-bold">
            تسجيل الدخول
          </Link>
        </p>
      </div>

      <div className="max-w-3xl mx-auto mt-16 grid gap-3 sm:grid-cols-3 text-sm">
        <div className="rounded-xl border bg-card p-4 space-y-1">
          <p className="font-bold">بدون تسجيل</p>
          <p className="text-muted-foreground leading-6">ابدأ فوراً — الحساب في الآخر مش في الأول.</p>
        </div>
        <div className="rounded-xl border bg-card p-4 space-y-1">
          <p className="font-bold">أرقام حقيقية</p>
          <p className="text-muted-foreground leading-6">نفس قواعد الحساب اللي بيستخدمها التطبيق.</p>
        </div>
        <div className="rounded-xl border bg-card p-4 space-y-1">
          <p className="font-bold">بياناتك لوحدك</p>
          <p className="text-muted-foreground leading-6">مش بتظهر لحد، ومش بتضيع لو عملت حساب.</p>
        </div>
      </div>
    </section>
  )
}

// ---------- Step 2: Mini setup ----------

function SetupStep(props: {
  state: DemoState
  patch: (p: Partial<DemoState>) => void
  price: number
  setupValid: boolean
  onBack: () => void
  onNext: () => void
}) {
  const { state, patch } = props
  const freq = normalizeFrequency(state.frequency)
  const needsWeekday = freq !== 'monthly'
  const priceWord = FREQUENCY_PRICE_WORD[freq] ?? FREQUENCY_PRICE_WORD.monthly
  const cycleWord = FREQUENCY_CYCLE_WORD[freq] ?? FREQUENCY_CYCLE_WORD.monthly

  return (
    <section className="container mx-auto px-4 md:px-6 py-10 md:py-16">
      <div className="max-w-md mx-auto space-y-6">
        <div className="text-center space-y-1.5">
          <h1 className="text-2xl font-extrabold tracking-tight">{ONBOARDING_COPY.basicsTitle}</h1>
          <p className="text-muted-foreground text-sm leading-6">
            اللي محتاجينه بس عشان نحسب الاستحقاق. تقدر تعدّله بعدين.
          </p>
        </div>

        <Card>
          <CardContent className="p-6">
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault()
                if (props.setupValid) props.onNext()
              }}
            >
              <div className="space-y-2">
                <Label htmlFor="proto_frequency">{ONBOARDING_COPY.frequencyLabel}</Label>
                <select
                  id="proto_frequency"
                  data-testid="frequency-select"
                  value={state.frequency}
                  onChange={(e) => {
                    const next = e.target.value as BillingFrequency
                    patch({
                      frequency: next,
                      weekday: next === 'monthly' ? null : state.weekday,
                    })
                  }}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm min-h-[44px]"
                >
                  {FREQUENCY_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value} disabled={o.disabled}>
                      {frequencyOptionLabel(o)}
                    </option>
                  ))}
                </select>
              </div>

              {needsWeekday ? (
                <div className="space-y-2">
                  <Label htmlFor="proto_weekday">{ONBOARDING_COPY.weekdayLabel}</Label>
                  <select
                    id="proto_weekday"
                    data-testid="weekday-select"
                    required
                    value={state.weekday === null ? '' : String(state.weekday)}
                    onChange={(e) => {
                      const v = e.target.value
                      patch({ weekday: v === '' ? null : Number(v) })
                    }}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm min-h-[44px]"
                  >
                    <option value="" disabled>
                      اختر يوم الأسبوع
                    </option>
                    {WEEKDAY_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-muted-foreground leading-5">{ONBOARDING_COPY.weekdayHint}</p>
                </div>
              ) : null}

              <div className="space-y-2">
                <Label htmlFor="proto_price">
                  {ONBOARDING_COPY.priceLabel(priceWord as string)}
                </Label>
                <Input
                  id="proto_price"
                  data-testid="price-input"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  placeholder="0"
                  required
                  value={state.priceInput}
                  onChange={(e) => patch({ priceInput: e.target.value })}
                  className="min-h-[44px]"
                />
                <p className="text-xs text-muted-foreground leading-5">
                  {(ONBOARDING_COPY.priceHint as (w: string) => string)(cycleWord)}
                </p>
                <p className="text-xs text-muted-foreground leading-5">{ONBOARDING_COPY.firstBillNote}</p>
              </div>

              {state.priceInput.trim() !== '' && props.price <= 0 ? (
                <p className="text-sm text-destructive">اكتب سعر أكبر من صفر.</p>
              ) : null}

              <Button
                type="submit"
                className="w-full min-h-[44px] font-bold"
                disabled={!props.setupValid}
              >
                {ONBOARDING_COPY.basicsSubmit}
                <ArrowLeft className="w-4 h-4" />
              </Button>
            </form>
          </CardContent>
        </Card>

        <button
          type="button"
          onClick={props.onBack}
          className="mx-auto flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          رجوع
        </button>
      </div>
    </section>
  )
}

// ---------- Step 3: Add students ----------

function StudentsStep(props: {
  state: DemoState
  price: number
  patch: (p: Partial<DemoState>) => void
  onAddStudent: (name: string, phone: string) => { error?: string }
  onRemoveStudent: (id: string) => void
  onOpenClaim: () => void
  onBack: () => void
  onNext: () => void
}) {
  const { state } = props
  const [raw, setRaw] = useState('')
  const [singleName, setSingleName] = useState('')
  const [singlePhone, setSinglePhone] = useState('')
  const [singleError, setSingleError] = useState<string | null>(null)

  const preview = useMemo(() => parsePaste(raw, state.students), [raw, state.students])
  const validRows = preview.rows.filter((r) => r.ok)
  const badRows = preview.rows.filter((r) => !r.ok)

  const saveImported = () => {
    if (validRows.length === 0) return
    const startsOn = firstBillDate(
      state.frequency,
      new Date(),
      state.frequency === 'monthly' ? null : state.weekday,
    )
    const added: DemoStudent[] = validRows.map((r) => ({
      id: newId(),
      name: r.name,
      phone: r.phone,
      monthly_price: props.price,
      frequency: state.frequency,
      starts_on: startsOn,
      next_due_date: startsOn,
    }))
    props.patch({ students: [...state.students, ...added], step: 'progress' })
  }

  const handleSingleAdd = () => {
    setSingleError(null)
    const res = props.onAddStudent(singleName, singlePhone)
    if (res.error) {
      setSingleError(res.error)
      return
    }
    setSingleName('')
    setSinglePhone('')
  }

  return (
    <section className="container mx-auto px-4 md:px-6 py-8 md:py-12">
      <div className="max-w-2xl mx-auto space-y-5">
        <ClaimBanner
          onOpenClaim={props.onOpenClaim}
          text="طلابك هيتنقلوا زي ما هم لما تنشئ حساب — التجربة دلوقتي على الجهاز ده بس."
        />

        <div className="space-y-1">
          <h1 className="text-2xl font-extrabold tracking-tight">ضيف طلابك</h1>
          <p className="text-sm text-muted-foreground leading-6">
            الصق قائمة أسماء — اسم في كل سطر، أو اسم وبعده رقم الموبايل بفاصلة أو Tab.
          </p>
        </div>

        {/* Paste list — primary path */}
        <Card>
          <CardContent className="p-5 space-y-4">
            <Label htmlFor="proto_paste" className="font-bold">
              الصق قائمة الطلاب
            </Label>
            <Textarea
              id="proto_paste"
              data-testid="paste-textarea"
              value={raw}
              onChange={(e) => setRaw(e.target.value)}
              rows={7}
              dir="auto"
              placeholder={'أحمد محمد\nسارة علي، 01012345678\nيوسف حسن\t01198765432'}
              className="min-h-[160px] text-base leading-8"
            />
            <p className="text-xs text-muted-foreground leading-5">
              الموبايل اختياري. أرقام مصرية بتتحوّل تلقائياً لـ +20، والسطور الفاضية أو الغلط بتتخطى.
            </p>

            {raw.trim() !== '' ? (
              <div className="space-y-3 rounded-xl border bg-muted/30 p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold">
                    {validRows.length > 0
                      ? `هيضاف ${validRows.length} طالب`
                      : 'مفيش طلاب جاهزين للإضافة'}
                  </p>
                  {preview.skippedBlank > 0 ? (
                    <span className="text-xs text-muted-foreground">
                      {preview.skippedBlank} سطر فاضي
                    </span>
                  ) : null}
                </div>

                {validRows.length > 0 ? (
                  <ul className="divide-y rounded-lg border bg-background max-h-56 overflow-auto">
                    {validRows.map((r) => (
                      <li
                        key={`${r.line}-${r.name}`}
                        className="flex items-center justify-between gap-2 px-3 py-2 text-sm"
                      >
                        <span className="font-bold truncate">{r.name}</span>
                        <span
                          dir="ltr"
                          className={cn(
                            'text-xs shrink-0',
                            r.phone ? 'text-muted-foreground' : 'text-muted-foreground/70',
                          )}
                        >
                          {r.phone ?? 'بدون رقم'}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : null}

                {badRows.length > 0 ? (
                  <ul className="space-y-1.5">
                    {badRows.map((r) => (
                      <li
                        key={`bad-${r.line}`}
                        className="flex items-start gap-2 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5"
                      >
                        <span className="font-bold shrink-0">سطر {r.line}:</span>
                        <span className="truncate">{r.raw}</span>
                        <span className="ms-auto shrink-0 font-bold">{r.reason}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : null}

            <Button
              type="button"
              data-testid="save-paste"
              onClick={saveImported}
              disabled={validRows.length === 0}
              className="w-full min-h-[44px] font-bold"
            >
              <Plus className="w-4 h-4" />
              {validRows.length > 0 ? `احفظ ${validRows.length} طالب وروح لحلقتك` : 'احفظ الطلاب'}
            </Button>
          </CardContent>
        </Card>

        {/* Single add — stays available */}
        <Card>
          <CardContent className="p-5 space-y-3">
            <p className="font-bold text-sm">أو ضيف طالب واحد</p>
            <div className="flex flex-col sm:flex-row gap-2">
              <Input
                data-testid="single-name"
                value={singleName}
                onChange={(e) => {
                  setSingleName(e.target.value)
                  setSingleError(null)
                }}
                placeholder="اسم الطالب"
                className="min-h-[44px] flex-1"
              />
              <Input
                data-testid="single-phone"
                value={singlePhone}
                onChange={(e) => {
                  setSinglePhone(e.target.value)
                  setSingleError(null)
                }}
                placeholder="الموبايل (اختياري)"
                inputMode="tel"
                dir="ltr"
                className="min-h-[44px] flex-1 sm:max-w-[190px]"
              />
              <Button
                type="button"
                variant="outline"
                data-testid="single-add"
                onClick={handleSingleAdd}
                className="min-h-[44px] font-bold"
              >
                <Plus className="w-4 h-4" />
                ضيف
              </Button>
            </div>
            {singleError ? <p className="text-sm text-destructive">{singleError}</p> : null}
          </CardContent>
        </Card>

        {/* Already added in this demo session */}
        {state.students.length > 0 ? (
          <Card>
            <CardContent className="p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="font-bold text-sm">طلابك دلوقتي ({state.students.length})</p>
                <Button
                  type="button"
                  data-testid="go-progress"
                  onClick={props.onNext}
                  className="min-h-[44px] font-bold"
                >
                  روح لحلقتك
                  <ArrowLeft className="w-4 h-4" />
                </Button>
              </div>
              <ul className="divide-y rounded-xl border">
                {state.students.map((s) => (
                  <li key={s.id} className="flex items-center justify-between gap-2 px-3 py-2">
                    <div className="min-w-0">
                      <p className="font-bold text-sm truncate">{s.name}</p>
                      {s.phone ? (
                        <p dir="ltr" className="text-xs text-muted-foreground text-end w-fit">
                          {s.phone}
                        </p>
                      ) : null}
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`حذف ${s.name}`}
                      onClick={() => props.onRemoveStudent(s.id)}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ) : null}

        <button
          type="button"
          onClick={props.onBack}
          className="mx-auto flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          رجوع للإعداد
        </button>
      </div>
    </section>
  )
}

// ---------- Step 4: Progress screen ----------

function ProgressStep(props: {
  state: DemoState
  today: Date
  onTogglePaid: (studentId: string) => void
  onOpenClaim: () => void
  onAddStudents: () => void
  onBack: () => void
}) {
  const { state, today } = props

  const rows = useMemo(
    () =>
      state.students.map((s) => {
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
      }),
    [state.students, state.payments, today],
  )

  const paidRows = rows.filter((r) => r.st.paymentState === 'paid')
  const unpaidRows = rows.filter(
    (r) => r.st.paymentState !== 'paid' && r.st.paymentState !== 'awaiting_start',
  )
  const awaitingRows = rows.filter((r) => r.st.paymentState === 'awaiting_start')

  const collected = paidRows.reduce((sum, r) => sum + (Number(r.student.monthly_price) || 0), 0)
  const outstanding = unpaidRows.reduce((sum, r) => sum + (Number(r.student.monthly_price) || 0), 0)
  const expectedHere = collected + outstanding
  const pct = expectedHere > 0 ? Math.round((collected / expectedHere) * 100) : 0

  const nextStart = useMemo(() => {
    const upcoming = rows
      .filter((r) => r.st.paymentState === 'awaiting_start')
      .map((r) => r.st.dueISO)
      .sort()
    return upcoming[0] ?? null
  }, [rows])

  const monthLabel = today.toLocaleDateString('ar-EG', { month: 'long', year: 'numeric' })

  return (
    <section className="container mx-auto px-4 md:px-6 py-6 md:py-10">
      <div className="max-w-2xl mx-auto space-y-5">
        <ClaimBanner onOpenClaim={props.onOpenClaim} />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold">حلقتك</h1>
            <p className="text-sm text-muted-foreground">{monthLabel}</p>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={props.onAddStudents}
            className="min-h-[44px] font-bold bg-transparent"
          >
            <Plus className="w-4 h-4" />
            إضافة طالب
          </Button>
        </div>

        {rows.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center space-y-3">
              <p className="font-bold text-lg">لسه مفيش طلاب</p>
              <p className="text-sm text-muted-foreground">ضيف طلابك الأول عشان تشوف الأرقام.</p>
              <Button type="button" onClick={props.onAddStudents} className="min-h-[44px] font-bold">
                <Plus className="w-4 h-4" />
                ضيف طلابك
              </Button>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Summary tiles */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <SummaryTile label="تحت الحساب" value={`${rows.length}`} hint="طالب" />
              <SummaryTile
                label="دفعوا"
                value={`${paidRows.length}`}
                hint={`${collected} ${CURRENCY_SYMBOL}`}
                tone="good"
              />
              <SummaryTile
                label="لسه عليهم"
                value={`${unpaidRows.length}`}
                hint={`${outstanding} ${CURRENCY_SYMBOL}`}
                tone={unpaidRows.length > 0 ? 'bad' : 'neutral'}
              />
              <SummaryTile
                label="لم يبدأ بعد"
                value={`${awaitingRows.length}`}
                hint={nextStart ? `يبدأ ${formatDueDateAr(nextStart)}` : '—'}
                tone="sky"
              />
            </div>

            {/* Progress bar */}
            <Card>
              <CardContent className="p-4 md:p-5 space-y-3">
                {expectedHere > 0 ? (
                  <>
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="font-bold">
                        حصّلت {collected} من {expectedHere} {CURRENCY_SYMBOL}
                      </span>
                      <span className="font-extrabold text-primary">{pct}%</span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full rounded-full bg-primary transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground leading-6">
                    لسه مفيش مستحقات — أول استحقاق{' '}
                    <span className="font-bold text-foreground">
                      {nextStart ? formatDueDateAr(nextStart) : '—'}
                    </span>
                    . لما يحين الموعد هيتحسب لكل طالب اللي عليه.
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Student list */}
            <div className="space-y-3">
              {rows.map(({ student, st }) => (
                <StudentRow
                  key={student.id}
                  student={student}
                  state={st}
                  onToggle={() => props.onTogglePaid(student.id)}
                />
              ))}
            </div>
          </>
        )}

        {/* Locked feature example (non-goal gate) */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-xl border border-dashed px-4 py-3 bg-muted/20">
          <span className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center shrink-0">
            <Lock className="w-4 h-4 text-muted-foreground" />
          </span>
          <div className="flex-1">
            <p className="text-sm font-bold">كود انضمام لأولياء الأمور وتنبيهات الدفع</p>
            <p className="text-xs text-muted-foreground leading-5">
              يتاح لما تنشئ حساب — أولياء الأمور يتابعوا حالة الدفع من عندهم.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={props.onOpenClaim}
            className="min-h-[44px] font-bold shrink-0 bg-background"
          >
            إنشاء حساب
          </Button>
        </div>

        <button
          type="button"
          onClick={props.onBack}
          className="mx-auto flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          رجوع للطلاب
        </button>
      </div>
    </section>
  )
}

function SummaryTile(props: {
  label: string
  value: string
  hint: string
  tone?: 'good' | 'bad' | 'sky' | 'neutral'
}) {
  const toneClass =
    props.tone === 'good'
      ? 'text-emerald-700'
      : props.tone === 'bad'
        ? 'text-red-700'
        : props.tone === 'sky'
          ? 'text-sky-700'
          : 'text-foreground'
  return (
    <Card>
      <CardContent className="p-3 md:p-4 space-y-0.5">
        <p className="text-xs text-muted-foreground">{props.label}</p>
        <p className={cn('text-2xl font-extrabold leading-tight', toneClass)}>{props.value}</p>
        <p className="text-xs text-muted-foreground truncate">{props.hint}</p>
      </CardContent>
    </Card>
  )
}

function StudentRow(props: {
  student: DemoStudent
  state: ReturnType<typeof billingState>
  onToggle: () => void
}) {
  const { student, state } = props
  const isPaid = state.paymentState === 'paid'
  const isAwaiting = state.paymentState === 'awaiting_start'
  const isOverdue = state.isOverdue && state.daysOverdue > 0

  return (
    <Card
      className={cn(
        'overflow-hidden border shadow-sm',
        isPaid && 'bg-emerald-50/50 border-emerald-100',
        isAwaiting && 'bg-sky-50/40 border-sky-100',
        !isPaid && !isAwaiting && isOverdue && 'bg-red-50/40 border-red-100',
      )}
    >
      <CardContent className="p-3 md:p-4 flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex items-start gap-3 min-w-0 flex-1">
          <span className="mt-0.5 shrink-0">
            {isPaid ? (
              <CheckCircle2 className="w-6 h-6 text-emerald-600" />
            ) : isAwaiting ? (
              <Clock className="w-6 h-6 text-sky-600" />
            ) : (
              <Clock className="w-6 h-6 text-red-500" />
            )}
          </span>
          <div className="min-w-0 space-y-1">
            <h3 className="font-black text-lg truncate">{student.name}</h3>
            <div className="flex flex-wrap items-center gap-1.5">
              {isPaid ? (
                <Badge className="bg-emerald-100 text-emerald-800 border-transparent">مدفوع</Badge>
              ) : isAwaiting ? (
                <Badge className="bg-sky-100 text-sky-700 border-transparent">لم يبدأ بعد</Badge>
              ) : isOverdue ? (
                <Badge className="bg-red-100 text-red-700 border-transparent">
                  متأخر {state.daysOverdue} يوم
                </Badge>
              ) : (
                <Badge className="bg-red-100 text-red-700 border-transparent">غير مدفوع</Badge>
              )}
              {student.phone ? (
                <span dir="ltr" className="text-[11px] text-muted-foreground">
                  {student.phone}
                </span>
              ) : (
                <span className="text-[11px] text-muted-foreground/70">بدون رقم</span>
              )}
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-muted-foreground">
              <span>
                الاشتراك:{' '}
                <span className="font-bold text-primary">
                  {student.monthly_price} {CURRENCY_SYMBOL}
                </span>
              </span>
              <span>
                {isAwaiting ? 'يبدأ' : 'الاستحقاق'} {formatDueDateAr(state.dueISO)}
              </span>
              <span>{state.periodLabel}</span>
            </div>
          </div>
        </div>

        <div className="shrink-0">
          {isPaid ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`تراجع عن دفع ${student.name}`}
              data-testid={`undo-${student.name}`}
              onClick={props.onToggle}
              className="h-11 w-11 text-red-600 hover:text-red-700 hover:bg-red-50"
            >
              <Undo2 className="w-4 h-4" />
            </Button>
          ) : (
            <Button
              type="button"
              data-testid={`pay-${student.name}`}
              onClick={props.onToggle}
              className="w-full sm:w-auto min-h-[44px] font-bold bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              تحديد كمدفوع
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

// ---------- Claim dialog (stub) ----------

function ClaimDialog(props: {
  open: boolean
  onOpenChange: (open: boolean) => void
  state: DemoState
  price: number
}) {
  const { state, price } = props
  const [stubClicked, setStubClicked] = useState(false)

  useEffect(() => {
    if (!props.open) setStubClicked(false)
  }, [props.open])

  const freq = normalizeFrequency(state.frequency)
  const priceWord = FREQUENCY_PRICE_WORD[freq] ?? FREQUENCY_PRICE_WORD.monthly
  const rateText = `${price} ${CURRENCY_SYMBOL} ${priceWord}`

  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-extrabold">احفظ حلقتك</DialogTitle>
          <DialogDescription className="leading-6">
            طلابك وإعداداتك هيتنقلوا زي ما هم — مش هتكتب حاجة تاني.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-xl border bg-muted/30 p-3 text-sm space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">الطلاب</span>
              <span className="font-bold">{state.students.length} طالب</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">السعر</span>
              <span className="font-bold">{rateText}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">الجدول</span>
              <span className="font-bold">{freqLabel(freq)}</span>
            </div>
          </div>

          <ul className="space-y-2 text-sm">
            <li className="flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-primary shrink-0 mt-0.5" />
              <span>بياناتك الحقيقية هتفضل زي ما هي.</span>
            </li>
            <li className="flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-primary shrink-0 mt-0.5" />
              <span>تفتح حلقتك من أي جهاز.</span>
            </li>
            <li className="flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-primary shrink-0 mt-0.5" />
              <span>كود انضمام لأولياء الأمور وإرسال الإيصالات والتنبيهات.</span>
            </li>
          </ul>

          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 leading-5">
            لو الإيميل ده عليه حساب بالفعل: نسجّل دخولك ونضيف الطلاب دول لحلقتك الحالية —
            من غير ما نغيّر بياناتك الموجودة.
          </div>

          <p className="text-xs text-muted-foreground leading-5">
            التجربة دي بتفضل على الجهاز ده لمدة {EXPIRY_DAYS} يوم. من غير حساب مش هتكون متاحة
            من جهاز تاني.
          </p>

          {stubClicked ? (
            <div className="rounded-xl border border-primary/30 bg-primary/5 p-3 text-sm leading-6">
              <p className="font-bold text-primary">هنا في النسخة الحقيقية يبدأ إنشاء الحساب.</p>
              <p className="text-muted-foreground mt-1">
                {state.students.length} طالب و{rateText} جاهزين للانتقال زي ما هم — مفيش إعادة كتابة.
              </p>
            </div>
          ) : null}
        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => props.onOpenChange(false)}
            className="min-h-[44px]"
          >
            لسه بجرّب
          </Button>
          <Button
            type="button"
            data-testid="claim-stub"
            onClick={() => setStubClicked(true)}
            className="min-h-[44px] font-bold"
          >
            إنشاء حساب
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
