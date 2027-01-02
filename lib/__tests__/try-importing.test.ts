import { describe, it, expect } from 'vitest'
import {
  parsePaste,
  PHONE_UNSUPPORTED_REASON,
  type ParsedRow,
} from '@/lib/try/importing'
import type { DemoStudent } from '@/lib/try/demo-state'

const noExisting: DemoStudent[] = []

function onlyRow(raw: string, existing: DemoStudent[] = noExisting): ParsedRow {
  const { rows } = parsePaste(raw, existing)
  expect(rows).toHaveLength(1)
  return rows[0]
}

describe('parsePaste', () => {
  it('splits a space-separated "name phone" line', () => {
    const row = onlyRow('أحمد محمد 01012345678')
    expect(row).toMatchObject({
      name: 'أحمد محمد',
      phone: '+201012345678',
      ok: true,
    })
  })

  it('splits a phone written with spaces after the name', () => {
    const row = onlyRow('خالد علي 010 1234 5678')
    expect(row).toMatchObject({
      name: 'خالد علي',
      phone: '+201012345678',
      ok: true,
    })
  })

  it('splits a phone-first line', () => {
    const row = onlyRow('01012345678 خالد محمود')
    expect(row).toMatchObject({
      name: 'خالد محمود',
      phone: '+201012345678',
      ok: true,
    })
  })

  it('splits a phone-first line with a spaced phone', () => {
    const row = onlyRow('010 1234 5678 خالد محمود')
    expect(row).toMatchObject({
      name: 'خالد محمود',
      phone: '+201012345678',
      ok: true,
    })
  })

  it('supports Saudi numbers and the + country prefix without separators', () => {
    expect(onlyRow('سارة 0512345678')).toMatchObject({
      name: 'سارة',
      phone: '+966512345678',
      ok: true,
    })
    expect(onlyRow('سارة +20 101 234 5678')).toMatchObject({
      name: 'سارة',
      phone: '+201012345678',
      ok: true,
    })
  })

  it('flags a phone-like tail that is not a valid number instead of gluing it to the name', () => {
    const row = onlyRow('أحمد محمد 12345678')
    expect(row).toMatchObject({
      name: 'أحمد محمد',
      phone: null,
      ok: false,
      reason: PHONE_UNSUPPORTED_REASON,
    })
    expect(parsePaste('أحمد محمد 12345678', noExisting).validCount).toBe(0)
  })

  it('flags an invalid spaced tail', () => {
    const row = onlyRow('أحمد محمد 010 12345')
    expect(row).toMatchObject({
      name: 'أحمد محمد',
      phone: null,
      ok: false,
      reason: PHONE_UNSUPPORTED_REASON,
    })
  })

  it('keeps comma, Arabic comma and tab separators working', () => {
    expect(onlyRow('أحمد محمد,01012345678')).toMatchObject({
      name: 'أحمد محمد',
      phone: '+201012345678',
      ok: true,
    })
    expect(onlyRow('أحمد محمد، 01012345678')).toMatchObject({
      name: 'أحمد محمد',
      phone: '+201012345678',
      ok: true,
    })
    expect(onlyRow('أحمد محمد\t01012345678')).toMatchObject({
      name: 'أحمد محمد',
      phone: '+201012345678',
      ok: true,
    })
  })

  it('still rejects a bare phone number with no name', () => {
    expect(onlyRow('01012345678')).toMatchObject({
      phone: null,
      ok: false,
      reason: 'من غير اسم',
    })
    expect(onlyRow('010 1234 5678')).toMatchObject({
      phone: null,
      ok: false,
      reason: 'من غير اسم',
    })
  })

  it('keeps a plain name-only line as a valid student without a phone', () => {
    expect(onlyRow('أحمد محمد')).toMatchObject({
      name: 'أحمد محمد',
      phone: null,
      ok: true,
    })
  })

  it('keeps duplicate detection for phone rows pasted with spaces', () => {
    const { rows, validCount } = parsePaste(
      'أحمد محمد 01012345678\nخالد علي 010 1234 5678',
      noExisting,
    )
    expect(rows[0]).toMatchObject({ name: 'أحمد محمد', ok: true })
    expect(rows[1]).toMatchObject({
      name: 'خالد علي',
      phone: '+201012345678',
      ok: false,
      reason: 'الرقم مكرر',
    })
    expect(validCount).toBe(1)
  })

  it('reads Arabic-Indic digits and stray bidi marks instead of gluing the phone to the name', () => {
    expect(onlyRow('أحمد محمد ٠١٠١٢٣٤٥٦٧٨')).toMatchObject({
      name: 'أحمد محمد',
      phone: '+201012345678',
      ok: true,
    })
    const bidi = onlyRow('\u200Fأحمد محمد\u200F ٠١٠ ١٢٣٤ ٥٦٧٨\u200F')
    expect(bidi).toMatchObject({
      name: 'أحمد محمد',
      phone: '+201012345678',
      ok: true,
    })
  })

  it('splits wrapped / punctuated phone numbers from the name', () => {
    expect(onlyRow('أحمد محمد (01012345678)')).toMatchObject({
      name: 'أحمد محمد',
      phone: '+201012345678',
      ok: true,
    })
    expect(onlyRow('(01012345678) - أحمد محمد')).toMatchObject({
      name: 'أحمد محمد',
      phone: '+201012345678',
      ok: true,
    })
    expect(onlyRow('أحمد محمد: 010-1234-5678.')).toMatchObject({
      name: 'أحمد محمد',
      phone: '+201012345678',
      ok: true,
    })
  })

  it('flags an invalid wrapped phone tail instead of keeping it in the name', () => {
    const row = onlyRow('أحمد محمد (12345678)')
    expect(row).toMatchObject({
      name: 'أحمد محمد',
      phone: null,
      ok: false,
      reason: PHONE_UNSUPPORTED_REASON,
    })
  })

  it('counts blank lines and valid rows across a mixed paste', () => {
    const { rows, skippedBlank, validCount } = parsePaste(
      'أحمد محمد 01012345678\n\nخالد علي,01098765432\nسارة 12345678\nمنى\n',
      noExisting,
    )
    expect(skippedBlank).toBe(2)
    expect(validCount).toBe(3)
    expect(rows.map((r) => r.ok)).toEqual([true, true, false, true])
    expect(rows.map((r) => r.phone)).toEqual([
      '+201012345678',
      '+201098765432',
      null,
      null,
    ])
  })
})
