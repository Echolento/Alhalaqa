// lib/phone-utils.ts
// Phone normalisation + validation for the two supported markets:
//   Egypt  +20  → 10 national digits (mobiles start with 1, local 01XXXXXXXXX)
//   Saudi  +966 → 9 national digits  (mobiles start with 5, local 05XXXXXXXX)
// E.164 mobile output is +20XXXXXXXXXX (12 digits) or +9665XXXXXXXX (12 digits).

export type PhoneCountry = 'EG' | 'SA'

export const PHONE_COUNTRY_CODES: Record<PhoneCountry, string> = {
  EG: '+20',
  SA: '+966',
}

/** National significant digits expected per country (mobile). */
export const PHONE_NSN_DIGITS: Record<PhoneCountry, number> = {
  EG: 10,
  SA: 9,
}

const BIDI_OR_CONTROL = /[\u200E\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g

/**
 * Text from WhatsApp/Excel/Arabic keyboards often carries Arabic-Indic digits
 * (٠١٠…) or invisible bidi marks. Normalize both to plain ASCII digits so
 * phone detection and formatting see the same number a human sees.
 */
export function normalizePhoneText(input: string): string {
  if (!input) return ''
  return input
    .replace(BIDI_OR_CONTROL, '')
    .replace(/[\u0660-\u0669]/g, (ch) => String(ch.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (ch) => String(ch.charCodeAt(0) - 0x06f0))
}

/**
 * Standardises a phone number to E.164 for Egypt (+20) or Saudi Arabia (+966).
 * Accepts local formats (010…, 051…), national digits without the trunk 0
 * (10 digits starting 1, 9 digits starting 5), country-coded digits (20…,
 * 966…) and the 00 international prefix. Returns the raw input when the shape
 * is not recognised (validation will then reject it).
 */
export function formatPhoneNumber(phone: string): string {
  if (!phone) return ''

  let digits = normalizePhoneText(phone).replace(/\D/g, '')
  if (!digits) return phone

  // International access prefix (00 instead of +).
  if (digits.startsWith('00')) digits = digits.slice(2)

  // Country-coded forms: +20 NNNNNNNNNN or +966 NNNNNNNNN.
  if (digits.length === 12 && digits.startsWith('20')) return `+${digits}`
  if (digits.length === 12 && digits.startsWith('966')) return `+${digits}`

  // Egyptian local mobile: 01XXXXXXXXX (11 digits with trunk 0).
  if (digits.length === 11 && digits.startsWith('0')) {
    return `+20${digits.slice(1)}`
  }

  // Saudi local mobile: 05XXXXXXXX (10 digits with trunk 0).
  if (digits.length === 10 && digits.startsWith('05')) {
    return `+966${digits.slice(1)}`
  }

  // Egyptian national mobile without trunk 0: 1XXXXXXXXX (10 digits).
  if (digits.length === 10 && digits.startsWith('1')) {
    return `+20${digits}`
  }

  // Saudi national mobile without trunk 0: 5XXXXXXXX (9 digits).
  if (digits.length === 9 && digits.startsWith('5')) {
    return `+966${digits}`
  }

  // Unrecognised — returned as-is so validation can reject it.
  return phone
}

/**
 * Validates an E.164 mobile number for Egypt (+20 + 10 digits) or
 * Saudi Arabia (+966 + mobile 5XXXXXXXX).
 */
export function isValidPhoneNumber(phone: string | null | undefined): boolean {
  if (!phone) return false
  return /^\+(20\d{10}|9665\d{8})$/.test(phone)
}

/**
 * National digits for editing in PhoneInput (strips +20 / +966 from accepted
 * inputs). Partial or unrecognised values fall back to bare digits.
 */
export function toNationalDigits(phone: string | null | undefined): string {
  const raw = (phone || '').trim()
  if (!raw) return ''
  const e164 = formatPhoneNumber(raw)
  if (isValidPhoneNumber(e164)) {
    return e164.startsWith('+966') ? e164.slice(4) : e164.slice(3)
  }
  return raw.replace(/\D/g, '')
}
