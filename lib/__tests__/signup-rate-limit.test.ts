import { beforeEach, describe, expect, it } from 'vitest'
import {
  checkSignupRateLimit,
  getClientIp,
  resetSignupRateLimit,
  SIGNUP_RATE_LIMIT_MAX,
  SIGNUP_RATE_LIMIT_WINDOW_MS,
} from '@/lib/signup-rate-limit'

beforeEach(() => {
  resetSignupRateLimit()
})

describe('getClientIp', () => {
  it('uses the first x-forwarded-for address', () => {
    const headers = new Headers({ 'x-forwarded-for': '203.0.113.7, 10.0.0.1' })
    expect(getClientIp(headers)).toBe('203.0.113.7')
  })

  it('falls back to x-real-ip and then a shared key', () => {
    expect(getClientIp(new Headers({ 'x-real-ip': '198.51.100.4' }))).toBe('198.51.100.4')
    expect(getClientIp(new Headers())).toBe('unknown')
  })
})

describe('checkSignupRateLimit', () => {
  it('allows five requests per IP per window, then blocks the sixth', () => {
    const now = 1_000_000
    for (let i = 0; i < SIGNUP_RATE_LIMIT_MAX; i += 1) {
      expect(checkSignupRateLimit('signup', '203.0.113.7', now).allowed).toBe(true)
    }
    const blocked = checkSignupRateLimit('signup', '203.0.113.7', now)
    expect(blocked.allowed).toBe(false)
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0)
  })

  it('keeps signup and resend buckets separate and isolates IPs', () => {
    const now = 1_000_000
    for (let i = 0; i < SIGNUP_RATE_LIMIT_MAX; i += 1) {
      checkSignupRateLimit('signup', '203.0.113.7', now)
    }
    expect(checkSignupRateLimit('signup', '203.0.113.7', now).allowed).toBe(false)
    expect(checkSignupRateLimit('resend', '203.0.113.7', now).allowed).toBe(true)
    expect(checkSignupRateLimit('signup', '203.0.113.8', now).allowed).toBe(true)
  })

  it('starts a fresh window once the old one expires', () => {
    const now = 1_000_000
    for (let i = 0; i < SIGNUP_RATE_LIMIT_MAX; i += 1) {
      checkSignupRateLimit('signup', '203.0.113.7', now)
    }
    expect(checkSignupRateLimit('signup', '203.0.113.7', now).allowed).toBe(false)
    expect(
      checkSignupRateLimit('signup', '203.0.113.7', now + SIGNUP_RATE_LIMIT_WINDOW_MS).allowed,
    ).toBe(true)
  })
})
