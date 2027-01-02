'use server'

// Imports a visitor's try-before-signup demo state into their real teacher
// account after they authenticate. Append-only for existing accounts; applies
// demo settings only when the account has no configuration/students yet.

import { revalidatePath } from 'next/cache'
import { requireUser } from './action-context'
import { logActivity } from './log-activity'
import { formatPhoneNumber, isValidPhoneNumber } from './phone-utils'
import { normalizeFrequency, normalizeWeekday, type BillingFrequency } from './billing-period'
import { isValidDueDate } from './billing-next'
import { nextDueAfterSettle } from './billing-cycle'
import { newDemoId, normalizeName, type DemoState } from '@/lib/try/demo-state'
import { splitNameAndPhone } from '@/lib/try/importing'

const MAX_STUDENTS = 200
const MAX_PAYMENTS = 400
const MAX_NAME_LENGTH = 120
const MAX_PRICE = 1_000_000

type CleanStudent = {
  localId: string
  name: string
  phone: string | null
  price: number
  frequency: BillingFrequency
  startsOn: string
  nextDueDate: string
}

type CleanPayload = {
  price: number
  frequency: BillingFrequency
  weekday: number | null
  students: CleanStudent[]
  paidMonths: Map<string, string[]>
}

const INVALID = { error: 'بيانات التجربة غير صالحة.' } as const

function sanitizePayload(raw: DemoState): CleanPayload | { error: string } {
  if (!raw || typeof raw !== 'object') return INVALID

  const price = Number(raw.priceInput)
  if (!Number.isFinite(price) || price <= 0 || price > MAX_PRICE) return INVALID

  const frequency = normalizeFrequency(raw.frequency)
  const weekday = normalizeWeekday(raw.weekday)
  if (frequency !== 'monthly' && weekday === null) return INVALID

  if (!Array.isArray(raw.students) || raw.students.length > MAX_STUDENTS) return INVALID

  const students: CleanStudent[] = []
  const byLocalId = new Set<string>()
  for (const row of raw.students) {
    if (!row || typeof row !== 'object') return INVALID
    const localId = typeof row.id === 'string' ? row.id : ''
    if (!localId || localId.length > 100 || byLocalId.has(localId)) return INVALID
    byLocalId.add(localId)

    let name = typeof row.name === 'string' ? row.name.trim().replace(/\s+/g, ' ') : ''
    // Demo rows saved before the paste-parser fix can still carry a valid
    // phone glued to the name. Strip it here so it never reaches the roster
    // (and the reminder emails) even from an older browser's localStorage.
    let gluedPhone: string | null = null
    const separated = splitNameAndPhone(name)
    if (separated?.valid) {
      name = separated.name
      gluedPhone = separated.phone
    }
    if (!name || name.length > MAX_NAME_LENGTH) return INVALID

    let phone: string | null = null
    if (typeof row.phone === 'string' && row.phone.trim()) {
      const formatted = formatPhoneNumber(row.phone)
      if (!isValidPhoneNumber(formatted)) return INVALID
      phone = formatted
    } else if (gluedPhone) {
      phone = gluedPhone
    }

    const studentPrice = Number(row.monthly_price)
    if (!Number.isFinite(studentPrice) || studentPrice < 0 || studentPrice > MAX_PRICE) {
      return INVALID
    }
    if (!isValidDueDate(row.starts_on) || !isValidDueDate(row.next_due_date)) return INVALID

    students.push({
      localId,
      name,
      phone,
      price: studentPrice,
      frequency: normalizeFrequency(row.frequency),
      startsOn: row.starts_on,
      nextDueDate: row.next_due_date,
    })
  }

  const paidMonths = new Map<string, string[]>()
  const rawPayments = Array.isArray(raw.payments) ? raw.payments : []
  if (rawPayments.length > MAX_PAYMENTS) return INVALID
  for (const payment of rawPayments) {
    if (!payment || typeof payment !== 'object') return INVALID
    if (payment.paid !== true) continue
    if (!byLocalId.has(payment.studentId) || !isValidDueDate(payment.month)) return INVALID
    const months = paidMonths.get(payment.studentId) ?? []
    if (!months.includes(payment.month)) months.push(payment.month)
    paidMonths.set(payment.studentId, months)
  }

  return { price, frequency, weekday, students, paidMonths }
}

export async function claimTryDemo(raw: DemoState) {
  const ctx = await requireUser()
  if ('error' in ctx) return ctx
  const { user, service } = ctx

  const payload = sanitizePayload(raw)
  if ('error' in payload) return payload

  let { data: teacher } = await service
    .from('teachers')
    .select('id, default_monthly_price')
    .eq('profile_id', user.id)
    .maybeSingle()

  if (!teacher) {
    const { data: created, error } = await service
      .from('teachers')
      .insert({ profile_id: user.id })
      .select('id, default_monthly_price')
      .single()
    if (error || !created) return { error: 'تعذر تجهيز الحساب — حاول مرة أخرى.' }
    teacher = created
  }

  const teacherId = (teacher as { id: string }).id
  const configuredPrice = Number(
    (teacher as { default_monthly_price?: unknown }).default_monthly_price,
  )

  const { data: existingRows, error: existingError } = await service
    .from('students')
    .select('name, phone')
    .eq('teacher_id', teacherId)
    .is('deleted_at', null)
  if (existingError) return { error: 'تعذر قراءة بيانات الحساب — حاول مرة أخرى.' }

  const existing = (existingRows ?? []) as { name: string | null; phone: string | null }[]
  const applySettings = existing.length === 0 && !(configuredPrice > 0)

  if (applySettings) {
    const { error } = await service
      .from('teachers')
      .update({
        default_monthly_price: payload.price,
        default_frequency: payload.frequency,
        default_weekday: payload.frequency === 'monthly' ? null : payload.weekday,
      })
      .eq('id', teacherId)
    if (error) return { error: 'تعذر حفظ إعدادات الحلقة — حاول مرة أخرى.' }
  }

  const seenPhones = new Set<string>()
  const seenNameOnly = new Set<string>()
  for (const row of existing) {
    const storedPhone = row.phone ? formatPhoneNumber(String(row.phone)) : ''
    if (storedPhone && isValidPhoneNumber(storedPhone)) seenPhones.add(storedPhone)
    else seenNameOnly.add(normalizeName(String(row.name ?? '')))
  }

  let imported = 0
  let skipped = 0
  let paymentsImported = 0

  for (const student of payload.students) {
    const nameKey = normalizeName(student.name)
    const duplicate = student.phone
      ? seenPhones.has(student.phone)
      : seenNameOnly.has(nameKey)
    if (duplicate) {
      skipped++
      continue
    }

    const studentId = newDemoId()
    const { error: insertError } = await service.from('students').insert({
      id: studentId,
      teacher_id: teacherId,
      name: student.name,
      phone: student.phone,
      monthly_price: student.price,
      frequency: student.frequency,
      starts_on: student.startsOn,
      next_due_date: student.nextDueDate,
    })
    if (insertError) return { error: 'تعذر حفظ بيانات الطلاب — حاول مرة أخرى.' }

    for (const month of payload.paidMonths.get(student.localId) ?? []) {
      const nextDue = nextDueAfterSettle(month, student.frequency, student.nextDueDate)
      const { error: settleError } = await service.rpc('settle_cycle', {
        p_student_id: studentId,
        p_cycle_key: month,
        p_amount: student.price,
        p_next_due: nextDue,
        p_proof_id: null,
        p_teacher_note: null,
      })
      if (settleError) {
        // Roll back this student so a retry re-imports it cleanly.
        await service.from('students').delete().eq('id', studentId)
        return { error: 'تعذر حفظ المدفوعات — حاول مرة أخرى.' }
      }
      paymentsImported++
    }

    if (student.phone) seenPhones.add(student.phone)
    else seenNameOnly.add(nameKey)
    imported++
  }

  if (imported > 0) {
    await logActivity(
      {
        actionType: 'student_bulk_add',
        entityType: 'student',
        details: { count: imported, source: 'try_demo' },
      },
      user.id,
    )
  }
  if (applySettings) {
    await logActivity(
      {
        actionType: 'onboarding_complete',
        entityType: 'teacher',
        details: { default_monthly_price: payload.price, source: 'try_demo' },
      },
      user.id,
    )
  }

  revalidatePath('/', 'layout')
  revalidatePath('/welcome')
  revalidatePath('/dashboard')
  revalidatePath('/dashboard/students')
  revalidatePath('/dashboard/settings')

  return {
    success: true as const,
    imported,
    skipped,
    paymentsImported,
    appliedSettings: applySettings,
  }
}
