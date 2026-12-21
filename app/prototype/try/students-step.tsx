'use client'

// PROTOTYPE — throwaway (branch: prototype/try-flow, issue #40).
// Step 3 of the try flow: students.
// Primary path = phone contacts import (teacher's students live in her phone
// contacts, not in a list). On Android Chrome the real Contact Picker API opens;
// everywhere else the button opens a simulated phone contact sheet so the flow
// can be judged on desktop. Paste-a-list is kept as a collapsed fallback.

import { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft,
  ChevronDown,
  Contact,
  ExternalLink,
  Plus,
  Trash2,
} from 'lucide-react'
import type { DemoState, DemoStudent } from './try-prototype'
import { ClaimBanner } from './claim-banner'
import { chromeIntentUrl, type DeviceEnv } from './device'
import { firstBillDate } from '@/lib/billing-next'
import { formatPhoneNumber, isValidPhoneNumber } from '@/lib/phone-utils'
import {
  ContactPickerError,
  isContactPickerAvailable,
  pickContacts,
  type PickedContact,
} from '@/lib/contacts'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

// —— Prototype fixtures: fake phone contacts so the flow is testable on desktop ——
const SIMULATED_CONTACTS: PickedContact[] = [
  { name: 'أحمد محمد عبد الرحمن', phone: '01012345678' },
  { name: 'سارة علي حسن', phone: '01098765432' },
  { name: 'يوسف حسن إبراهيم', phone: '01198765432' },
  { name: 'منى إبراهيم', phone: '01234567890' },
  { name: 'خالد محمود', phone: '01555512345' },
  { name: 'عمر عبد الرحمن', phone: '+20 111 234 5678' },
  { name: 'عبدالعزيز الشمري', phone: '+966 55 123 4567' },
  { name: 'نورة القحطاني', phone: '0559876543' },
  { name: 'فاطمة الزهراء', phone: '01012345678' }, // duplicate number
  { name: 'أستاذ محمود', phone: '' }, // saved without a number
  { name: '', phone: '01011112222' }, // saved without a name
]

const BLOCKED_COPY =
  'هذا المتصفح لا يستطيع فتح جهات الاتصال. ثبّت «الحلقة» من Chrome مرة واحدة، وبعدها يعمل الزر من أيقونة التطبيق.'

type ReviewItem = {
  id: string
  name: string
  phone: string | null
  showPhone: string | null
  checked: boolean
  ok: boolean
  /** Contact had no name — editable inline; becomes importable once named. */
  needsName: boolean
  /** Cannot be imported even with a name (bad or duplicate phone / name). */
  locked?: boolean
  reason?: string
}

function normName(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase()
}

function localNewId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `s-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

function normalizePickedPhone(raw: string): string {
  if (!raw.replace(/\D/g, '')) return ''
  return formatPhoneNumber(raw)
}

function buildContactReview(items: PickedContact[], existing: DemoStudent[]): ReviewItem[] {
  const seenPhones = new Set<string>()
  const seenNameOnly = new Set<string>()
  for (const s of existing) {
    if (s.phone) seenPhones.add(s.phone)
    else seenNameOnly.add(normName(s.name))
  }

  return items.map((c, i) => {
    const id = `contact-${Date.now()}-${i}`
    const name = (c.name ?? '').trim().replace(/\s+/g, ' ')
    const rawPhone = (c.phone ?? '').trim()

    if (rawPhone) {
      const formatted = normalizePickedPhone(rawPhone)
      if (!isValidPhoneNumber(formatted)) {
        return {
          id,
          name: name || 'بدون اسم',
          phone: null,
          showPhone: rawPhone,
          checked: false,
          ok: false,
          needsName: false,
          locked: true,
          reason: 'رقم مش مدعوم (مصر/السعودية)',
        }
      }
      if (seenPhones.has(formatted)) {
        return {
          id,
          name: name || 'بدون اسم',
          phone: null,
          showPhone: formatted,
          checked: false,
          ok: false,
          needsName: false,
          locked: true,
          reason: 'الرقم مكرر',
        }
      }
      seenPhones.add(formatted)
      if (!name) {
        // Saved without a name: let the teacher name them right here.
        return {
          id,
          name: '',
          phone: formatted,
          showPhone: formatted,
          checked: false,
          ok: false,
          needsName: true,
        }
      }
      return {
        id,
        name,
        phone: formatted,
        showPhone: formatted,
        checked: true,
        ok: true,
        needsName: false,
      }
    }

    // No phone number saved with the contact.
    if (!name) {
      return {
        id,
        name: '',
        phone: null,
        showPhone: null,
        checked: false,
        ok: false,
        needsName: true,
      }
    }
    const key = normName(name)
    if (seenNameOnly.has(key)) {
      return {
        id,
        name,
        phone: null,
        showPhone: null,
        checked: false,
        ok: false,
        needsName: false,
        locked: true,
        reason: 'الاسم مكرر',
      }
    }
    seenNameOnly.add(key)
    return { id, name, phone: null, showPhone: null, checked: true, ok: true, needsName: false }
  })
}

// —— Paste parsing (fallback path) ——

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

  raw.split(/\r?\n/).forEach((line, i) => {
    const lineNo = i + 1
    const trimmed = line.trim()
    if (!trimmed) {
      skippedBlank++
      return
    }

    const m = trimmed.match(/^([^,\t،]+)(?:[,\t،](.*))?$/)
    const name = (m?.[1] ?? '').trim().replace(/\s+/g, ' ')
    const rest = (m?.[2] ?? '').trim()

    if (!name) {
      rows.push({ line: lineNo, raw: trimmed, name: '', phone: null, ok: false, reason: 'الاسم فاضي' })
      return
    }

    // A bare phone number on its own line is a contact without a name, not a
    // student called "01012345678".
    if (!rest && /^[+\d][\d\s\-()]{7,}$/.test(trimmed)) {
      rows.push({ line: lineNo, raw: trimmed, name, phone: null, ok: false, reason: 'من غير اسم' })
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
          reason: 'رقم مش مدعوم (مصر/السعودية)',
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

export function StudentsStep(props: {
  env: DeviceEnv | null
  state: DemoState
  price: number
  patch: (p: Partial<DemoState>) => void
  onAddStudent: (name: string, phone: string) => { error?: string }
  onRemoveStudent: (id: string) => void
  onOpenClaim: () => void
  onBack: () => void
  onNext: () => void
}) {
  const { state, env } = props
  const inAppAndroid = !!(env?.inApp && env.isAndroid)
  const isIOS = !!env?.isIOS

  // Contacts import state
  const [sheetOpen, setSheetOpen] = useState(false)
  const [simSelected, setSimSelected] = useState<boolean[]>(() =>
    SIMULATED_CONTACTS.map(() => true),
  )
  const [review, setReview] = useState<ReviewItem[] | null>(null)
  const [pickerError, setPickerError] = useState<string | null>(null)
  const [chromeUrl, setChromeUrl] = useState<string | null>(null)
  // Paste fallback state
  const [pasteOpen, setPasteOpen] = useState(false)

  useEffect(() => {
    if (env?.isAndroid) {
      setChromeUrl(chromeIntentUrl(window.location.href))
    }
    // Manual entry / paste is the primary path where contacts cannot work.
    if (env && (env.isIOS || (env.inApp && env.isAndroid))) {
      setPasteOpen(true)
    }
  }, [env])

  // Single add state
  const [singleName, setSingleName] = useState('')
  const [singlePhone, setSinglePhone] = useState('')
  const [singleError, setSingleError] = useState<string | null>(null)

  const [raw, setRaw] = useState('')
  const preview = useMemo(() => parsePaste(raw, state.students), [raw, state.students])
  const validRows = preview.rows.filter((r) => r.ok)
  const badRows = preview.rows.filter((r) => !r.ok)

  function applyPicked(picked: PickedContact[]) {
    if (!picked.length) return
    setPickerError(null)
    setReview(buildContactReview(picked, state.students))
  }

  async function handlePickContacts() {
    if (!isContactPickerAvailable()) {
      if (env?.isAndroid) {
        // Real Android browser without the API (Samsung Internet etc.): only
        // Chrome can open the native picker — no simulation on a device.
        setPickerError('استيراد جهات الاتصال بيشتغل في Chrome على الأندرويد.')
        return
      }
      // Desktop / headless: run the prototype simulation so the flow is testable.
      setSimSelected(SIMULATED_CONTACTS.map(() => true))
      setSheetOpen(true)
      return
    }
    setPickerError(null)
    try {
      const picked = await pickContacts()
      if (!picked.length) return
      applyPicked(picked)
    } catch (err) {
      const blocked = err instanceof ContactPickerError && err.reason === 'blocked'
      setPickerError(blocked ? BLOCKED_COPY : 'تعذر الوصول إلى جهات الاتصال')
    }
  }

  function confirmSimulation() {
    const picked = SIMULATED_CONTACTS.filter((_, i) => simSelected[i])
    setSheetOpen(false)
    applyPicked(picked)
  }

  function toggleReview(id: string) {
    setReview((prev) =>
      prev
        ? prev.map((r) => (r.id === id && r.ok ? { ...r, checked: !r.checked } : r))
        : prev,
    )
  }

  function updateReviewName(id: string, value: string) {
    setReview((prev) => {
      if (!prev) return prev
      const trimmed = value.trim().replace(/\s+/g, ' ')
      return prev.map((r) => {
        if (r.id !== id || !r.needsName) return r
        if (!trimmed) {
          return { ...r, name: value, ok: false, checked: false, reason: undefined }
        }
        if (!r.phone) {
          const key = normName(trimmed)
          const dupExisting = state.students.some(
            (s) => !s.phone && normName(s.name) === key,
          )
          const dupInReview = prev.some(
            (o) =>
              o.id !== r.id &&
              o.needsName &&
              o.phone === null &&
              o.ok &&
              normName(o.name) === key,
          )
          if (dupExisting || dupInReview) {
            return { ...r, name: value, ok: false, checked: false, reason: 'الاسم مكرر' }
          }
        }
        return { ...r, name: value, ok: true, checked: true, reason: undefined }
      })
    })
  }

  function saveContacts() {
    if (!review) return
    const chosen = review.filter((r) => r.ok && r.checked)
    if (!chosen.length) return
    const startsOn = firstBillDate(
      state.frequency,
      new Date(),
      state.frequency === 'monthly' ? null : state.weekday,
    )
    const added: DemoStudent[] = chosen.map((r) => ({
      id: localNewId(),
      name: r.name,
      phone: r.phone,
      monthly_price: props.price,
      frequency: state.frequency,
      starts_on: startsOn,
      next_due_date: startsOn,
    }))
    props.patch({ students: [...state.students, ...added], step: 'progress' })
  }

  function saveImported() {
    if (validRows.length === 0) return
    const startsOn = firstBillDate(
      state.frequency,
      new Date(),
      state.frequency === 'monthly' ? null : state.weekday,
    )
    const added: DemoStudent[] = validRows.map((r) => ({
      id: localNewId(),
      name: r.name,
      phone: r.phone,
      monthly_price: props.price,
      frequency: state.frequency,
      starts_on: startsOn,
      next_due_date: startsOn,
    }))
    props.patch({ students: [...state.students, ...added], step: 'progress' })
  }

  function handleSingleAdd() {
    setSingleError(null)
    const res = props.onAddStudent(singleName, singlePhone)
    if (res.error) {
      setSingleError(res.error)
      return
    }
    setSingleName('')
    setSinglePhone('')
  }

  const chosenCount = review ? review.filter((r) => r.ok && r.checked).length : 0
  const needNameCount = review ? review.filter((r) => r.needsName && !r.ok).length : 0
  const lockedCount = review ? review.filter((r) => r.locked).length : 0
  const simChosenCount = simSelected.filter(Boolean).length

  // Anything needing attention (unnamed / duplicate / bad number) sits at the
  // top so it is visible without scrolling. Rows never reorder while typing.
  const issueRows = review ? review.filter((r) => r.locked || r.needsName) : []
  const cleanRows = review ? review.filter((r) => !r.locked && !r.needsName) : []

  function renderReviewRow(r: ReviewItem) {
    const highlighted = r.locked || (r.needsName && !r.ok)
    return (
      <li
        key={r.id}
        className={cn(
          'flex items-start gap-3 px-3 py-2.5',
          highlighted && 'bg-amber-50/60',
        )}
      >
        <Checkbox
          checked={r.ok && r.checked}
          disabled={!r.ok}
          onCheckedChange={() => toggleReview(r.id)}
          aria-label={r.name || r.showPhone || 'جهة اتصال'}
          className="mt-1"
        />
        <div className="min-w-0 flex-1 space-y-1">
          {r.needsName ? (
            <>
              <Input
                value={r.name}
                onChange={(e) => updateReviewName(r.id, e.target.value)}
                placeholder="اكتب اسم الطالب"
                aria-label={r.showPhone ? `اسم الطالب ${r.showPhone}` : 'اسم الطالب'}
                data-testid={`review-name-${r.showPhone ?? 'nophone'}`}
                className="h-9 min-h-[40px] text-sm font-bold"
              />
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                {r.showPhone ? (
                  <span dir="ltr" className="text-xs text-muted-foreground tabular-nums">
                    {r.showPhone}
                  </span>
                ) : (
                  <span className="text-xs text-muted-foreground">بدون رقم</span>
                )}
                {r.reason ? (
                  <span className="text-xs font-bold text-amber-800">· {r.reason}</span>
                ) : null}
              </div>
            </>
          ) : (
            <>
              <p
                className={cn(
                  'font-bold text-sm truncate',
                  r.locked && 'text-muted-foreground',
                )}
              >
                {r.name || 'بدون اسم'}
              </p>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                {r.showPhone ? (
                  <span dir="ltr" className="text-xs text-muted-foreground tabular-nums">
                    {r.showPhone}
                  </span>
                ) : (
                  <span className="text-xs text-muted-foreground">بدون رقم</span>
                )}
                {r.locked && r.reason ? (
                  <span className="text-xs font-bold text-amber-800">· {r.reason}</span>
                ) : null}
              </div>
            </>
          )}
        </div>
      </li>
    )
  }

  const contactsImportCard = isIOS ? (
          <Card>
            <CardContent className="p-5">
              <div className="flex items-start gap-3">
                <span className="w-10 h-10 rounded-lg bg-muted text-muted-foreground flex items-center justify-center shrink-0">
                  <Contact className="w-5 h-5" />
                </span>
                <div className="space-y-0.5">
                  <p className="font-bold">استيراد جهات الاتصال على الآيفون</p>
                  <p className="text-sm text-muted-foreground leading-6">
                    الاستيراد المباشر من جهات الاتصال متاح على أندرويد (Chrome) بس. هنا ضيف
                    الطالب بالاسم أو الصق قائمة جاهزة — الاتنين شغالين تحت.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        ) : inAppAndroid ? (
          <Card>
            <CardContent className="p-5 space-y-4">
              <div className="flex items-start gap-3">
                <span className="w-10 h-10 rounded-lg bg-muted text-muted-foreground flex items-center justify-center shrink-0">
                  <Contact className="w-5 h-5" />
                </span>
                <div className="space-y-0.5">
                  <p className="font-bold">استورد من جهات الاتصال</p>
                  <p className="text-sm text-muted-foreground leading-6">
                    إحنا جوّه متصفح واتساب، ومش بنقدر نوصل لجهات الاتصال من هنا. افتح الرابط
                    في Chrome واستوردهم كلهم مرة واحدة — أو كمّل من هنا بالاسم أو القائمة.
                  </p>
                </div>
              </div>
              {chromeUrl ? (
                <Button asChild className="w-full min-h-[48px] font-bold text-base">
                  <a href={chromeUrl} data-testid="open-chrome">
                    افتح في Chrome
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </Button>
              ) : null}
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="p-5 space-y-4">
              <div className="flex items-start gap-3">
                <span className="w-10 h-10 rounded-lg bg-muted text-muted-foreground flex items-center justify-center shrink-0">
                  <Contact className="w-5 h-5" />
                </span>
                <div className="space-y-0.5">
                  <p className="font-bold">استورد من جهات الاتصال</p>
                  <p className="text-sm text-muted-foreground leading-6">
                    الاسم والرقم زي ما هم محفوظين على موبايلك — اختار كذا طالب مرة واحدة.
                  </p>
                </div>
              </div>

              <Button
                type="button"
                data-testid="pick-contacts"
                onClick={handlePickContacts}
                className="w-full min-h-[48px] font-bold text-base"
              >
                <Contact className="w-5 h-5" />
                اختار من جهات الاتصال
              </Button>

              {pickerError ? (
                <div className="rounded-lg border border-dashed p-3 text-xs leading-5 text-muted-foreground space-y-2">
                  <p>{pickerError}</p>
                  {chromeUrl ? (
                    <a
                      href={chromeUrl}
                      className="inline-flex items-center gap-1 font-bold text-primary underline underline-offset-2 rounded-sm focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                    >
                      افتح في Chrome
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setSimSelected(SIMULATED_CONTACTS.map(() => true))
                        setSheetOpen(true)
                      }}
                      className="font-bold text-primary underline underline-offset-2 rounded-sm focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                    >
                      جرّب المحاكاة بدلها
                    </button>
                  )}
                </div>
              ) : null}
            </CardContent>
          </Card>
        )

  return (
    <section className="container mx-auto px-4 md:px-6 py-8 md:py-12">
      <div className="max-w-2xl mx-auto space-y-5">
        <ClaimBanner
          onOpenClaim={props.onOpenClaim}
          text="الطلاب اللي ضفتهم هيتنقلوا زي ما هم — التجربة دلوقتي على الجهاز ده بس."
        />

        <div className="space-y-1">
          <h1 className="text-2xl font-extrabold tracking-tight">ضيف طلابك</h1>
          <p className="text-sm text-muted-foreground leading-6">
            {inAppAndroid
              ? 'افتح الرابط في Chrome للاستيراد من جهات الاتصال — أو ضيفهم من هنا بالاسم أو القائمة.'
              : isIOS
                ? 'ضيف طلابك بالاسم أو الصق قائمة — الاستيراد المباشر من جهات الاتصال متاح على أندرويد.'
                : 'أغلب المعلمين أسماء طلابهم محفوظة على الموبايل — استوردهم من جهات الاتصال.'}
          </p>
        </div>

        {!review ? contactsImportCard : null}

        {/* Review before saving (picked contacts) */}
        {review ? (
          <Card>
            <CardContent className="p-5 space-y-4">
              <div>
                <p className="font-bold">راجع طلابك</p>
                <p className="text-xs text-muted-foreground leading-5 mt-0.5">
                  اللي عليه مشكلة أو من غير اسم في الأول فوق. شيل علامة عن أي حد مش عايزه،
                  وسمّي اللي من غير اسم عشان يتضاف.
                </p>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1.5 text-xs font-bold">
                  <span className="text-emerald-700">{chosenCount} هيتضافوا</span>
                  {needNameCount > 0 ? (
                    <span className="text-amber-800">{needNameCount} محتاجين اسم</span>
                  ) : null}
                  {lockedCount > 0 ? (
                    <span className="text-amber-800">{lockedCount} مش هيتضافوا</span>
                  ) : null}
                </div>
              </div>

              <Button
                type="button"
                data-testid="save-contacts"
                onClick={saveContacts}
                disabled={chosenCount === 0}
                className="w-full min-h-[44px] font-bold"
              >
                <Plus className="w-4 h-4" />
                {chosenCount > 0
                  ? `احفظ ${chosenCount} طالب وروح لحلقتك`
                  : needNameCount > 0
                    ? 'كمّل أسماء الطلاب الأول'
                    : 'اختار طالب واحد على الأقل'}
              </Button>

              {issueRows.length > 0 ? (
                <div className="space-y-1.5">
                  <p className="text-xs font-bold text-amber-800">
                    محتاجين مراجعة ({issueRows.length})
                  </p>
                  <ul className="divide-y divide-border/70 rounded-lg bg-muted/40 max-h-72 overflow-auto">
                    {issueRows.map(renderReviewRow)}
                  </ul>
                </div>
              ) : null}

              {cleanRows.length > 0 ? (
                <div className="space-y-1.5">
                  <p className="text-xs font-bold text-muted-foreground">
                    جاهزين للإضافة ({cleanRows.length})
                  </p>
                  <ul className="divide-y divide-border/70 rounded-lg bg-muted/40 max-h-72 overflow-auto">
                    {cleanRows.map(renderReviewRow)}
                  </ul>
                </div>
              ) : null}
            </CardContent>
          </Card>
        ) : null}

        {/* Contact import sits under the review once there is a batch to revise */}
        {review ? contactsImportCard : null}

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

        {/* Fallback: paste a list (collapsed by default) */}
        <Card>
          <CardContent className="p-0">
            <button
              type="button"
              data-testid="paste-toggle"
              onClick={() => setPasteOpen((v) => !v)}
              className="flex w-full items-center justify-between gap-3 px-5 py-4 text-start rounded-t-lg focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <span className="space-y-0.5">
                <span className="block font-bold text-sm text-balance">عندك قائمة أسماء جاهزة؟</span>
                <span className="block text-xs text-muted-foreground">
                  الصقها هنا — اسم في كل سطر، أو اسم وبعده رقم الموبايل.
                </span>
              </span>
              <ChevronDown
                className={cn(
                  'w-5 h-5 shrink-0 text-muted-foreground transition-transform',
                  pasteOpen && 'rotate-180',
                )}
              />
            </button>

            {pasteOpen ? (
              <div className="px-5 pb-5 space-y-4 border-t pt-4">
                <div className="space-y-2">
                  <Label htmlFor="proto_paste" className="font-bold">
                    الصق قائمة الطلاب
                  </Label>
                  <Textarea
                    id="proto_paste"
                    data-testid="paste-textarea"
                    value={raw}
                    onChange={(e) => setRaw(e.target.value)}
                    rows={6}
                    dir="auto"
                    placeholder={'أحمد محمد\nسارة علي، 01012345678\nيوسف حسن\t01198765432'}
                    className="min-h-[140px] text-base leading-8"
                  />
                  <p className="text-xs text-muted-foreground leading-5">
                    الموبايل اختياري. الأرقام المصرية والسعودية بتتحوّل تلقائياً لـ +20 / +966، والسطور الفاضية أو الغلط بتتخطى.
                  </p>
                </div>

                {raw.trim() !== '' ? (
                  <div className="space-y-3 rounded-lg bg-muted/40 p-3">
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
                      <ul className="divide-y divide-border/60 max-h-56 overflow-auto">
                        {validRows.map((r) => (
                          <li
                            key={`${r.line}-${r.name}`}
                            className="flex items-center justify-between gap-2 px-1 py-2 text-sm"
                          >
                            <span className="font-bold truncate">{r.name}</span>
                            <span dir="ltr" className="text-xs shrink-0 text-muted-foreground tabular-nums">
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
                            className="flex items-start gap-2 text-xs text-amber-800 bg-amber-50 rounded-lg px-2.5 py-1.5"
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
              </div>
            ) : null}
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
              <ul className="divide-y divide-border/70 rounded-lg bg-muted/40 max-h-64 overflow-auto">
                {state.students.map((s) => (
                  <li key={s.id} className="flex items-center justify-between gap-2 px-3 py-2">
                    <div className="min-w-0">
                      <p className="font-bold text-sm truncate">{s.name}</p>
                      {s.phone ? (
                        <p dir="ltr" className="text-xs text-muted-foreground w-fit">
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
          className="mx-auto flex items-center gap-1 rounded-md px-2 py-1 text-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          رجوع للإعداد
        </button>
      </div>

      {/* Simulated phone contact sheet (prototype stand-in for the native picker) */}
      <Dialog open={sheetOpen} onOpenChange={setSheetOpen}>
        <DialogContent className="max-w-md p-0 gap-0">
          <DialogHeader className="px-5 pt-5 pb-3 border-b">
            <DialogTitle className="text-lg font-extrabold">جهات الاتصال</DialogTitle>
            <DialogDescription className="text-xs leading-5">
              نموذج تجريبي: دي جهات اتصال افتراضية عشان تجرب من غير موبايل. على Android
              Chrome الزر بيفتح قائمة جهات الاتصال الحقيقية.
            </DialogDescription>
          </DialogHeader>

          <div className="px-5 py-2 flex items-center justify-between border-b bg-muted/30">
            <span className="text-xs text-muted-foreground">اختار الطلاب</span>
            <button
              type="button"
              className="rounded-sm text-xs font-bold text-primary focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
              onClick={() =>
                setSimSelected(SIMULATED_CONTACTS.map((_, i) => simChosenCount < SIMULATED_CONTACTS.length ? true : !simSelected[i]))
              }
            >
              {simChosenCount === SIMULATED_CONTACTS.length ? 'إلغاء الكل' : 'تحديد الكل'}
            </button>
          </div>

          <ul className="max-h-80 overflow-auto divide-y">
            {SIMULATED_CONTACTS.map((c, i) => (
              <li key={`${c.name}-${c.phone}-${i}`}>
                <label className="flex items-center gap-3 px-5 py-3 cursor-pointer hover:bg-muted/40">
                  <Checkbox
                    checked={simSelected[i]}
                    onCheckedChange={() =>
                      setSimSelected((prev) => prev.map((v, idx) => (idx === i ? !v : v)))
                    }
                    aria-label={c.name || c.phone || 'جهة اتصال'}
                  />
                  <span className="w-9 h-9 rounded-full bg-muted text-muted-foreground font-bold text-sm flex items-center justify-center shrink-0">
                    {(c.name || '؟').charAt(0)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold text-sm truncate">
                      {c.name || 'بدون اسم'}
                    </span>
                    {c.phone ? (
                      <span dir="ltr" className="block text-xs text-muted-foreground w-fit tabular-nums">
                        {c.phone}
                      </span>
                    ) : (
                      <span className="block text-xs text-muted-foreground">بدون رقم</span>
                    )}
                  </span>
                </label>
              </li>
            ))}
          </ul>

          <DialogFooter className="px-5 py-4 border-t gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setSheetOpen(false)}
              className="min-h-[44px]"
            >
              إلغاء
            </Button>
            <Button
              type="button"
              data-testid="sim-confirm"
              onClick={confirmSimulation}
              disabled={simChosenCount === 0}
              className="min-h-[44px] font-bold"
            >
              استورد المختارين ({simChosenCount})
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  )
}
