import { describe, it, expect } from 'vitest'
import {
  formatPhoneNumber,
  getPhoneCountry,
  isValidPhoneNumber,
  splitPhone,
} from '@/lib/phone-utils'

describe('formatPhoneNumber', () => {
  it('formats 11-digit Egyptian number starting with 0', () => {
    expect(formatPhoneNumber('01012345678')).toBe('+201012345678')
  })

  it('formats 10-digit number (already stripped leading 0)', () => {
    expect(formatPhoneNumber('1012345678')).toBe('+201012345678')
  })

  it('formats 12-digit number starting with 20', () => {
    expect(formatPhoneNumber('201012345678')).toBe('+201012345678')
  })

  it('formats number already in +20 format', () => {
    expect(formatPhoneNumber('+201012345678')).toBe('+201012345678')
  })

  it('strips non-digit characters', () => {
    expect(formatPhoneNumber('010 123 45678')).toBe('+201012345678')
    expect(formatPhoneNumber('010-123-45678')).toBe('+201012345678')
  })

  it('returns empty string for empty input', () => {
    expect(formatPhoneNumber('')).toBe('')
  })

  it('returns raw input for unrecognised format', () => {
    expect(formatPhoneNumber('123')).toBe('123')
  })

  it('formats Saudi local 05 number', () => {
    expect(formatPhoneNumber('0512345678')).toBe('+966512345678')
  })

  it('formats Saudi national 9-digit number', () => {
    expect(formatPhoneNumber('512345678')).toBe('+966512345678')
  })

  it('formats Saudi number already in +966 format with spaces', () => {
    expect(formatPhoneNumber('+966 51 234 5678')).toBe('+966512345678')
  })

  it('formats Saudi 00-prefixed and country-coded forms', () => {
    expect(formatPhoneNumber('00966512345678')).toBe('+966512345678')
    expect(formatPhoneNumber('966512345678')).toBe('+966512345678')
  })

  it('formats Egyptian 00-prefixed form', () => {
    expect(formatPhoneNumber('00201012345678')).toBe('+201012345678')
  })
})

describe('isValidPhoneNumber', () => {
  it('accepts valid +20 number with 10 digits', () => {
    expect(isValidPhoneNumber('+201012345678')).toBe(true)
  })

  it('rejects number without +20 prefix', () => {
    expect(isValidPhoneNumber('01012345678')).toBe(false)
  })

  it('rejects null or undefined', () => {
    expect(isValidPhoneNumber(null)).toBe(false)
    expect(isValidPhoneNumber(undefined)).toBe(false)
  })

  it('rejects too few digits', () => {
    expect(isValidPhoneNumber('+20123')).toBe(false)
  })

  it('rejects too many digits', () => {
    expect(isValidPhoneNumber('+2010123456789')).toBe(false)
  })

  it('rejects empty string', () => {
    expect(isValidPhoneNumber('')).toBe(false)
  })

  it('accepts valid Saudi +966 mobile numbers', () => {
    expect(isValidPhoneNumber('+966512345678')).toBe(true)
  })

  it('rejects Saudi non-mobile or wrong-length numbers', () => {
    expect(isValidPhoneNumber('+966112345678')).toBe(false)
    expect(isValidPhoneNumber('+96651234567')).toBe(false)
    expect(isValidPhoneNumber('+9665123456789')).toBe(false)
  })

  it('rejects other countries', () => {
    expect(isValidPhoneNumber('+971501234567')).toBe(false)
  })
})

describe('getPhoneCountry', () => {
  it('detects Egypt and Saudi Arabia', () => {
    expect(getPhoneCountry('+201012345678')).toBe('EG')
    expect(getPhoneCountry('+966512345678')).toBe('SA')
    expect(getPhoneCountry('+971501234567')).toBeNull()
    expect(getPhoneCountry(null)).toBeNull()
  })
})

describe('splitPhone', () => {
  it('strips the country code for both markets', () => {
    expect(splitPhone('+201012345678')).toEqual({ country: 'EG', national: '1012345678' })
    expect(splitPhone('+966512345678')).toEqual({ country: 'SA', national: '512345678' })
    expect(splitPhone('0512345678')).toEqual({ country: 'SA', national: '512345678' })
    expect(splitPhone('')).toEqual({ country: null, national: '' })
  })
})
