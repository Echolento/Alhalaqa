'use client'

// PROTOTYPE — throwaway (branch: prototype/try-flow, issue #40).
// Full try-before-signup flow in one self-contained client file.
// - State: sessionStorage only, no Supabase, no auth, no server actions.
// - Billing: imports the real lib/billing-state.ts (parity by construction).
// - Students: phone contacts import is the primary path (see students-step.tsx);
//   paste-list is a collapsed fallback.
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
  ChevronLeft,
  Clock,
  ExternalLink,
  Lock,
  Plus,
  RotateCcw,
  ShieldCheck,
  Undo2,
} from 'lucide-react'
import { StudentsStep } from './students-step'
import { ClaimBanner } from './claim-banner'
import { chromeIntentUrl, detectDeviceEnv, type DeviceEnv } from './device'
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
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

const STORAGE_KEY = 'alhalaqa:prototype:try:v1'
const EXPIRY_DAYS = 14

export type Step = 'entry' | 'setup' | 'students' | 'progress'

export type DemoStudent = {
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

export type DemoState = {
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
  const [env, setEnv] = useState<DeviceEnv | null>(null)

  // Detect after mount (server render has no navigator).
  useEffect(() => {
    setEnv(detectDeviceEnv())
  }, [])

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
        نسخة تجريبية — البيانات محفوظة على الجهاز ده بس · مش جزء من التطبيق
      </div>

      {/* Header — on mobile the step nav drops to its own row */}
      <header className="border-b border-border bg-background sticky top-0 z-40">
        <div className="container mx-auto px-4 md:px-6 py-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <Link
            href="/"
            className="order-1 flex items-center gap-2.5 shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <span className="w-11 h-11 bg-card border border-border rounded-lg flex items-center justify-center p-1">
              <Image src="/Logo.png" alt="الحلقة" width={36} height={36} className="object-contain" />
            </span>
            <span className="font-extrabold text-lg">الحلقة</span>
          </Link>

          {state.step !== 'entry' ? (
            <nav
              className="order-3 w-full justify-center flex items-center gap-1 text-xs md:text-sm sm:order-2 sm:w-auto"
              aria-label="خطوات التجربة"
            >
              <StepChip
                n={1}
                label="الإعداد"
                active={state.step === 'setup'}
                done={canGoSetup && state.step !== 'setup'}
                disabled={!canGoSetup}
                onClick={() => canGoSetup && patch({ step: 'setup' })}
              />
              <ChevronLeft className="w-4 h-4 text-muted-foreground shrink-0" aria-hidden />
              <StepChip
                n={2}
                label="الطلاب"
                active={state.step === 'students'}
                done={canGoStudents && state.step === 'progress'}
                disabled={!canGoStudents}
                onClick={() => canGoStudents && patch({ step: 'students' })}
              />
              <ChevronLeft className="w-4 h-4 text-muted-foreground shrink-0" aria-hidden />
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
            <div className="order-2">
              <Button asChild>
                <Link href="/auth/signup">إنشاء حساب</Link>
              </Button>
            </div>
          )}

          {state.step !== 'entry' ? (
            <Button
              variant="ghost"
              onClick={() => {
                if (window.confirm('تبدأ من الأول؟ كل اللي في التجربة هيتمسح.')) restart()
              }}
              className="order-2 sm:order-3 min-h-[44px] px-2 sm:px-3 text-muted-foreground shrink-0"
              aria-label="ابدأ من جديد"
            >
              <RotateCcw className="w-4 h-4" />
              <span className="hidden sm:inline">ابدأ من جديد</span>
            </Button>
          ) : null}
        </div>
      </header>

      <main className="flex-1">
        {state.step === 'entry' && (
          <EntryStep env={env} onStart={() => patch({ step: 'setup' })} />
        )}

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

// ---------- Step 1: Entry ----------

function EntryStep(props: { env: DeviceEnv | null; onStart: () => void }) {
  const { env } = props
  const [proceed, setProceed] = useState(false)
  const [chromeUrl, setChromeUrl] = useState<string | null>(null)

  useEffect(() => {
    if (env?.inApp && env.isAndroid) {
      setChromeUrl(chromeIntentUrl(window.location.href))
    }
  }, [env])

  // Android in-app browser (WhatsApp/Instagram/…) is where shared links land,
  // and it cannot open the contacts picker. Route to Chrome BEFORE any data is
  // typed, otherwise the session stays stuck in the WebView.
  const needsChrome = !!(env?.inApp && env.isAndroid) && !proceed

  return (
    <section className="container mx-auto px-6 py-14 md:py-24">
      <div className="max-w-2xl mx-auto text-center space-y-6">
        <h1 className="text-4xl md:text-5xl font-bold leading-tight text-balance">
          جرّب الحلقة <span className="text-primary">بطلابك الحقيقيين</span>
        </h1>
        <p className="text-lg text-muted-foreground max-w-xl mx-auto leading-8 text-pretty">
          استورد طلابك من جهات الاتصال على موبايلك، وشوف مستحقاتك بالأرقام الحقيقية —
          قبل ما تعمل حساب. كل اللي تضيفه هنا ينتقل معاك لما تسجّل.
        </p>

        {needsChrome ? (
          <div className="max-w-md mx-auto rounded-lg border bg-card p-5 text-start space-y-4">
            <div className="space-y-1">
              <h2 className="text-lg font-extrabold text-balance">فتحت الرابط من واتساب؟</h2>
              <p className="text-sm text-muted-foreground leading-6 text-pretty">
                استيراد جهات الاتصال بيشتغل جوّه Chrome بس. افتح نفس الرابط في Chrome
                بضغطة واحدة، وهتلاقي طلابك بالاسم والرقم جاهزين.
              </p>
            </div>
            {chromeUrl ? (
              <Button asChild className="w-full min-h-[48px] text-base font-extrabold">
                <a href={chromeUrl}>
                  افتح في Chrome
                  <ExternalLink className="w-4 h-4" />
                </a>
              </Button>
            ) : null}
            <button
              type="button"
              onClick={() => {
                setProceed(true)
                props.onStart()
              }}
              className="mx-auto block rounded-md px-2 py-1 text-xs font-bold text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              كمّل من هنا بدون استيراد جهات الاتصال
            </button>
          </div>
        ) : (
          <div className="pt-2">
            <Button size="lg" className="text-lg px-8 min-h-[52px]" onClick={props.onStart}>
              جرّب بحلقتي
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </div>
        )}

        {!needsChrome ? (
          <p className="text-sm text-muted-foreground">
            عندك حساب بالفعل؟{' '}
            <Link
              href="/auth/login"
              className="text-primary hover:underline font-bold rounded-sm focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              تسجيل الدخول
            </Link>
          </p>
        ) : null}
      </div>

      <p className="max-w-2xl mx-auto mt-16 text-center text-sm text-muted-foreground">
        بدون تسجيل · أرقام حقيقية بنفس قواعد التطبيق · بياناتك لوحدك
      </p>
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
          className="mx-auto flex items-center gap-1 rounded-md px-2 py-1 text-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          رجوع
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
    <section className="container mx-auto px-4 md:px-6 pt-6 md:pt-10 pb-28">
      <div className="max-w-2xl mx-auto space-y-5">
        <ClaimBanner onOpenClaim={props.onOpenClaim} />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-balance">حلقتك</h1>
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
            {/* Summary panel — one surface, hairline separators */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-px overflow-hidden rounded-lg border bg-border">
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
                      <span className="font-extrabold text-primary tabular-nums">{pct}%</span>
                    </div>
                    <div
                      className="h-2.5 w-full rounded-full bg-muted overflow-hidden"
                      role="progressbar"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={pct}
                      aria-label="نسبة التحصيل"
                    >
                      <div
                        className="h-full rounded-full bg-primary transition-all duration-500 motion-reduce:transition-none"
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
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-lg bg-muted/40 px-4 py-3">
          <span className="w-9 h-9 rounded-md bg-background flex items-center justify-center shrink-0">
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
            onClick={props.onOpenClaim}
            className="min-h-[44px] font-bold shrink-0"
          >
            إنشاء حساب
          </Button>
        </div>

        <button
          type="button"
          onClick={props.onBack}
          className="mx-auto flex items-center gap-1 rounded-md px-2 py-1 text-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          رجوع للطلاب
        </button>
      </div>

      {/* Persistent bottom claim bar — the account option stays in reach while scrolling */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background">
        <div className="container mx-auto max-w-2xl px-4 py-3 flex items-center justify-between gap-3">
          <p className="text-sm font-bold leading-5">
            <span className="hidden sm:inline">كل اللي عملته هنا ينتقل معاك لحسابك.</span>
            <span className="sm:hidden">احفظ حلقتك دلوقتي</span>
          </p>
          <Button
            type="button"
            data-testid="claim-bottom"
            onClick={props.onOpenClaim}
            className="min-h-[46px] px-5 font-extrabold shrink-0"
          >
            إنشاء حساب مجاناً
            <ArrowLeft className="w-4 h-4" />
          </Button>
        </div>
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
  const hintTone =
    props.tone === 'good'
      ? 'text-emerald-700'
      : props.tone === 'bad'
        ? 'text-red-700'
        : props.tone === 'sky'
          ? 'text-sky-700'
          : 'text-muted-foreground'
  return (
    <div className="bg-card p-3 md:p-4 space-y-0.5">
      <p className="text-xs text-muted-foreground">{props.label}</p>
      <p className="text-2xl font-extrabold leading-tight tabular-nums text-foreground">
        {props.value}
      </p>
      <p className={cn('text-xs truncate', hintTone)}>{props.hint}</p>
    </div>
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
        'overflow-hidden border shadow-none',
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
                <span dir="ltr" className="text-xs text-muted-foreground tabular-nums">
                  {student.phone}
                </span>
              ) : (
                <span className="text-xs text-muted-foreground">بدون رقم</span>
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

        <div className="shrink-0 sm:w-[132px] flex sm:justify-end">
          {isPaid ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`تراجع عن دفع ${student.name}`}
              title="تراجع عن الدفع"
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

function GoogleIcon() {
  return (
    <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  )
}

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
          <div className="rounded-lg bg-muted/40 p-3 text-sm space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">الطلاب</span>
              <span className="font-bold tabular-nums">{state.students.length} طالب</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">السعر</span>
              <span className="font-bold tabular-nums">{rateText}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">الجدول</span>
              <span className="font-bold">{freqLabel(freq)}</span>
            </div>
          </div>

          <ul className="space-y-2 text-sm">
            <li className="flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
              <span>بياناتك الحقيقية هتفضل زي ما هي، وتفتح حلقتك من أي جهاز.</span>
            </li>
            <li className="flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
              <span>كود انضمام لأولياء الأمور وإرسال الإيصالات والتنبيهات.</span>
            </li>
          </ul>

          <div className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900 leading-5">
            لو الإيميل ده عليه حساب بالفعل: نسجّل دخولك ونضيف الطلاب دول لحلقتك الحالية —
            من غير ما نغيّر بياناتك الموجودة.
          </div>

          <p className="text-xs text-muted-foreground leading-5">
            التجربة دي بتفضل على الجهاز ده لمدة {EXPIRY_DAYS} يوم. من غير حساب مش هتكون متاحة
            من جهاز تاني.
          </p>

          {stubClicked ? (
            <div className="rounded-lg bg-muted/40 p-3 text-sm leading-6">
              <p className="font-bold">هنا في النسخة الحقيقية يفتح تسجيل الدخول بحساب Google.</p>
              <p className="text-muted-foreground mt-1">
                {state.students.length} طالب و{rateText} ينتقلوا معاك زي ما هم — مفيش إعادة كتابة.
              </p>
            </div>
          ) : null}
        </div>

        <div className="space-y-3">
          <Button
            type="button"
            data-testid="claim-google"
            onClick={() => setStubClicked(true)}
            className="w-full min-h-[52px] text-base font-extrabold gap-3"
          >
            <span className="w-7 h-7 rounded-full bg-white flex items-center justify-center shrink-0">
              <GoogleIcon />
            </span>
            المتابعة باستخدام Google
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            أو{' '}
            <Link
              href="/auth/signup"
              className="font-bold text-primary underline-offset-2 hover:underline rounded-sm focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              أكمل بالبريد وكلمة السر
            </Link>
          </p>
        </div>
      </DialogContent>
    </Dialog>
  )
}
