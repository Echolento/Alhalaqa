// Pure import/review logic for the students step: contact → review rows,
// inline renaming, paste parsing, and single-student validation.

import type { PickedContact } from '@/lib/contacts'
import { formatPhoneNumber, isValidPhoneNumber, normalizePhoneText } from '@/lib/phone-utils'
import {
  makeDemoStudent,
  newDemoId,
  normalizeName,
  type DemoStudent,
} from './demo-state'

export const PHONE_UNSUPPORTED_REASON = 'رقم مش مدعوم (مصر/السعودية)'

// Phone-looking text: starts with a digit/+ and is made only of phone
// characters. Used to separate a phone from a name when there is no comma/tab.
const PHONE_SHAPE = /^[+\d][\d\s\-().]{6,}$/
// Wrapping punctuation a phone picks up in pasted lists: (010…), "010…",
// - 010…, 010…, etc. Only edges are stripped so a name's inner words stay put.
const EDGE_DECOR = /^[\s"'([{<«\-–—:|•·.,،;]+|[\s"')\]}>»\-–—:|•·.,،;]+$/g

function stripEdgeDecor(value: string): string {
  return value.replace(EDGE_DECOR, '').trim()
}

function looksLikePhone(value: string): boolean {
  const candidate = stripEdgeDecor(value)
  return PHONE_SHAPE.test(candidate) && candidate.replace(/\D/g, '').length >= 8
}

function normalizePhone(value: string): string | null {
  const cleaned = stripEdgeDecor(value).replace(/\s+/g, '')
  const formatted = formatPhoneNumber(cleaned)
  return isValidPhoneNumber(formatted) ? formatted : null
}

function cleanNamePart(value: string): string {
  return stripEdgeDecor(value).replace(/\s+/g, ' ')
}

type SpacedPhoneSplit =
  | { name: string; phone: string; valid: true }
  | { name: string; phone: null; valid: false }

/**
 * Splits "name phone" or "phone name" lines pasted with spaces instead of a
 * comma/tab. A phone-like tail that fails validation returns valid: false so
 * the row can be flagged instead of silently imported with the number glued
 * into the name.
 */
export function splitNameAndPhone(line: string): SpacedPhoneSplit | null {
  const normalized = normalizePhoneText(line)
  const tokens = Array.from(normalized.matchAll(/\S+/g))
  if (tokens.length < 2) return null

  // Name first, phone at the end (including spaced numbers like 010 1234 5678
  // and wrapped forms like (01012345678)).
  let trailingInvalid: SpacedPhoneSplit | null = null
  for (let i = 1; i < tokens.length; i++) {
    const start = tokens[i].index!
    const suffix = normalized.slice(start).trim()
    if (!looksLikePhone(suffix)) continue
    const name = cleanNamePart(normalized.slice(0, start))
    if (!name) continue
    const phone = normalizePhone(suffix)
    if (phone) return { name, phone, valid: true }
    if (!trailingInvalid) trailingInvalid = { name, phone: null, valid: false }
  }

  // Phone first, name at the end (e.g. "01012345678 خالد" or spaced number).
  let leadingInvalid: SpacedPhoneSplit | null = null
  for (let j = tokens.length - 2; j >= 0; j--) {
    const token = tokens[j]
    const end = token.index! + token[0].length
    const prefix = normalized.slice(0, end).trim()
    if (!looksLikePhone(prefix)) continue
    const name = cleanNamePart(normalized.slice(end))
    if (!name) continue
    const phone = normalizePhone(prefix)
    if (phone) return { name, phone, valid: true }
    if (!leadingInvalid) leadingInvalid = { name, phone: null, valid: false }
  }

  return trailingInvalid ?? leadingInvalid
}

export type ReviewItem = {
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

export type ParsedRow = {
  line: number
  raw: string
  name: string
  phone: string | null
  ok: boolean
  reason?: string
}

/** Minimal shape needed to spot duplicates — works for demo and real roster rows. */
export type ExistingStudent = {
  name?: string | null
  phone?: string | null
}

function seedSeen(existing: ExistingStudent[]): {
  seenPhones: Set<string>
  seenNameOnly: Set<string>
} {
  const seenPhones = new Set<string>()
  const seenNameOnly = new Set<string>()
  for (const s of existing) {
    if (s.phone) seenPhones.add(formatPhoneNumber(s.phone))
    else if (s.name) seenNameOnly.add(normalizeName(s.name))
  }
  return { seenPhones, seenNameOnly }
}

export function buildContactReview(
  items: PickedContact[],
  existing: ExistingStudent[],
): ReviewItem[] {
  const { seenPhones, seenNameOnly } = seedSeen(existing)

  return items.map((c) => {
    const id = newDemoId()
    const name = (c.name ?? '').trim().replace(/\s+/g, ' ')
    const rawPhone = (c.phone ?? '').trim()

    if (rawPhone) {
      const formatted = formatPhoneNumber(rawPhone)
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
          reason: PHONE_UNSUPPORTED_REASON,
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
    const key = normalizeName(name)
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

export function toggleReviewItem(review: ReviewItem[], id: string): ReviewItem[] {
  return review.map((r) => (r.id === id && r.ok ? { ...r, checked: !r.checked } : r))
}

export function renameReviewItem(
  review: ReviewItem[],
  id: string,
  value: string,
  existing: ExistingStudent[],
): ReviewItem[] {
  const trimmed = value.trim().replace(/\s+/g, ' ')
  return review.map((r) => {
    if (r.id !== id || !r.needsName) return r
    if (!trimmed) {
      return { ...r, name: value, ok: false, checked: false, reason: undefined }
    }
    if (!r.phone) {
      const key = normalizeName(trimmed)
      const dupExisting = existing.some(
        (s) => !s.phone && normalizeName(s.name ?? '') === key,
      )
      const dupInReview = review.some(
        (o) =>
          o.id !== r.id &&
          o.needsName &&
          o.phone === null &&
          o.ok &&
          normalizeName(o.name) === key,
      )
      if (dupExisting || dupInReview) {
        return { ...r, name: value, ok: false, checked: false, reason: 'الاسم مكرر' }
      }
    }
    return { ...r, name: value, ok: true, checked: true, reason: undefined }
  })
}

export function reviewSummary(review: ReviewItem[]) {
  const chosenCount = review.filter((r) => r.ok && r.checked).length
  const needNameCount = review.filter((r) => r.needsName && !r.ok).length
  const lockedCount = review.filter((r) => r.locked).length
  // Anything needing attention sits at the top so it is visible without
  // scrolling. Rows never reorder while typing.
  const issueRows = review.filter((r) => r.locked || r.needsName)
  const cleanRows = review.filter((r) => !r.locked && !r.needsName)
  return { chosenCount, needNameCount, lockedCount, issueRows, cleanRows }
}

export function parsePaste(
  raw: string,
  existing: ExistingStudent[],
): { rows: ParsedRow[]; skippedBlank: number; validCount: number } {
  const rows: ParsedRow[] = []
  let skippedBlank = 0
  const { seenPhones, seenNameOnly } = seedSeen(existing)

  raw.split(/\r?\n/).forEach((line, i) => {
    const lineNo = i + 1
    const trimmed = line.trim()
    if (!trimmed) {
      skippedBlank++
      return
    }

    // Normalize Arabic-Indic digits and invisible bidi marks before looking
    // for a phone; raw stays untouched for error messages.
    const normalizedLine = normalizePhoneText(trimmed).trim()

    const m = normalizedLine.match(/^([^,\t،]+)(?:[,\t،](.*))?$/)
    const name = cleanNamePart(m?.[1] ?? '')
    const rest = (m?.[2] ?? '').trim()

    if (!name) {
      rows.push({ line: lineNo, raw: trimmed, name: '', phone: null, ok: false, reason: 'الاسم فاضي' })
      return
    }

    // A bare phone number on its own line is a contact without a name, not a
    // student called "01012345678".
    if (!rest && looksLikePhone(normalizedLine)) {
      rows.push({ line: lineNo, raw: trimmed, name, phone: null, ok: false, reason: 'من غير اسم' })
      return
    }

    // No comma/tab: accept "name phone" and "phone name" pasted with spaces.
    if (!rest) {
      const split = splitNameAndPhone(normalizedLine)
      if (split && !split.valid) {
        rows.push({
          line: lineNo,
          raw: trimmed,
          name: split.name,
          phone: null,
          ok: false,
          reason: PHONE_UNSUPPORTED_REASON,
        })
        return
      }
      if (split && split.valid) {
        if (seenPhones.has(split.phone)) {
          rows.push({ line: lineNo, raw: trimmed, name: split.name, phone: split.phone, ok: false, reason: 'الرقم مكرر' })
          return
        }
        seenPhones.add(split.phone)
        rows.push({ line: lineNo, raw: trimmed, name: split.name, phone: split.phone, ok: true })
        return
      }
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
          reason: PHONE_UNSUPPORTED_REASON,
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

    const key = normalizeName(name)
    if (seenNameOnly.has(key)) {
      rows.push({ line: lineNo, raw: trimmed, name, phone: null, ok: false, reason: 'الاسم مكرر' })
      return
    }
    seenNameOnly.add(key)
    rows.push({ line: lineNo, raw: trimmed, name, phone: null, ok: true })
  })

  return { rows, skippedBlank, validCount: rows.filter((r) => r.ok).length }
}

type StudentDefaults = {
  price: number
  frequency: DemoStudent['frequency']
  weekday: number | null
}

function buildStudents(
  rows: { name: string; phone: string | null }[],
  defaults: StudentDefaults,
): DemoStudent[] {
  return rows.map((r) =>
    makeDemoStudent({
      name: r.name,
      phone: r.phone,
      price: defaults.price,
      frequency: defaults.frequency,
      weekday: defaults.weekday,
    }),
  )
}

export function studentsFromReview(review: ReviewItem[], defaults: StudentDefaults): DemoStudent[] {
  return buildStudents(
    review.filter((r) => r.ok && r.checked),
    defaults,
  )
}

export function studentsFromPaste(validRows: ParsedRow[], defaults: StudentDefaults): DemoStudent[] {
  return buildStudents(validRows, defaults)
}

/** Validates + builds one manually added student, preserving the existing errors. */
export function prepareSingleStudent(params: {
  name: string
  phoneRaw: string
  existing: DemoStudent[]
  price: number
  frequency: DemoStudent['frequency']
  weekday: number | null
}): { error: string } | { student: DemoStudent } {
  const { name, phoneRaw, existing, price, frequency, weekday } = params
  const cleanName = name.trim().replace(/\s+/g, ' ')
  if (!cleanName) return { error: 'اكتب اسم الطالب' }

  let phone: string | null = null
  if (phoneRaw.trim()) {
    const formatted = formatPhoneNumber(phoneRaw.replace(/\s+/g, ''))
    if (!isValidPhoneNumber(formatted)) {
      return { error: 'رقم غير مدعوم — الأرقام المدعومة مصر (+20) والسعودية (+966)' }
    }
    if (existing.some((s) => s.phone === formatted)) {
      return { error: 'الرقم ده مضاف بالفعل' }
    }
    phone = formatted
  } else if (existing.some((s) => !s.phone && normalizeName(s.name) === normalizeName(cleanName))) {
    return { error: 'الاسم ده مضاف بالفعل' }
  }

  return {
    student: makeDemoStudent({ name: cleanName, phone, price, frequency, weekday }),
  }
}
