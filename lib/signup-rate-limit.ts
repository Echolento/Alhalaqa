/**
 * Best-effort per-IP throttle for the signup and confirmation-resend server
 * actions. Moving signup onto Supabase's admin generateLink bypassed GoTrue's
 * built-in per-IP limit, so this restores a guard before any account is created
 * or any Resend email is sent.
 *
 * In-memory means per instance: it stops a single script hitting one serverless
 * instance, not a distributed attack. Prune expired buckets on every check.
 */

export type SignupRateLimitKind = 'signup' | 'resend'

export const SIGNUP_RATE_LIMIT_WINDOW_MS = 5 * 60_000
export const SIGNUP_RATE_LIMIT_MAX = 5

type Bucket = { count: number; resetAt: number }

const buckets = new Map<string, Bucket>()

/** Test helper: clear all in-memory buckets. */
export function resetSignupRateLimit() {
  buckets.clear()
}

/** Read the client address from proxy headers, falling back to a shared key. */
export function getClientIp(headersLike: Pick<Headers, 'get'>): string {
  const forwarded = headersLike.get('x-forwarded-for')
  const first = forwarded?.split(',')[0]?.trim()
  if (first) return first
  const realIp = headersLike.get('x-real-ip')?.trim()
  return realIp || 'unknown'
}

export function checkSignupRateLimit(
  kind: SignupRateLimitKind,
  ip: string,
  now = Date.now(),
): { allowed: boolean; retryAfterSeconds?: number } {
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key)
  }

  const key = `${kind}:${ip || 'unknown'}`
  const existing = buckets.get(key)
  if (existing) {
    if (existing.count >= SIGNUP_RATE_LIMIT_MAX) {
      return {
        allowed: false,
        retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
      }
    }
    existing.count += 1
    return { allowed: true }
  }

  buckets.set(key, { count: 1, resetAt: now + SIGNUP_RATE_LIMIT_WINDOW_MS })
  return { allowed: true }
}
