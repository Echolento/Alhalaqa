import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  buildSignupConfirmUrl,
  buildSignupEmail,
  resetSignupConfirmationCooldown,
  sendSignupConfirmation,
} from '@/lib/signup-confirmation'

const mockGenerateLink = vi.fn()
const mockSendEmail = vi.fn()
const mockGetResend = vi.fn()

vi.mock('@/lib/email-actions', () => ({
  getResend: () => mockGetResend(),
}))

vi.mock('@/lib/supabase/service', () => ({
  createServiceClient: () => ({
    auth: { admin: { generateLink: (...args: any[]) => mockGenerateLink(...args) } },
  }),
}))

const token = (value: string) => ({
  data: { properties: { hashed_token: value }, user: { id: 'u1' } },
  error: null,
})

beforeEach(() => {
  vi.clearAllMocks()
  resetSignupConfirmationCooldown()
  mockGetResend.mockReturnValue({
    emails: { send: (...args: any[]) => mockSendEmail(...args) },
  })
  mockGenerateLink.mockResolvedValue(token('tok-123'))
  mockSendEmail.mockResolvedValue({ data: { id: 'email-1' }, error: null })
})

describe('buildSignupConfirmUrl', () => {
  it('builds a same-origin confirm URL with type and destination', () => {
    const url = new URL(
      buildSignupConfirmUrl({
        siteUrl: 'https://www.alhalaqa.com',
        tokenHash: 'a+b/c=',
        type: 'signup',
      }),
    )
    expect(`${url.origin}${url.pathname}`).toBe('https://www.alhalaqa.com/auth/confirm')
    expect(url.searchParams.get('token_hash')).toBe('a+b/c=')
    expect(url.searchParams.get('type')).toBe('signup')
    expect(url.searchParams.get('next')).toBe('/welcome')
  })
})

describe('buildSignupEmail', () => {
  it('includes the link in HTML and plain text and escapes the name', () => {
    const { html, text } = buildSignupEmail({
      confirmUrl: 'https://www.alhalaqa.com/auth/confirm?token_hash=abc&type=signup',
      fullName: '<b>Amina</b>',
    })
    expect(html).toContain('مرحباً &lt;b&gt;Amina&lt;/b&gt;،')
    expect(html).toContain('token_hash=abc&amp;type=signup')
    expect(html).not.toContain('<b>Amina</b>')
    expect(text).toContain('https://www.alhalaqa.com/auth/confirm?token_hash=abc&type=signup')
    expect(text).toContain('مرحباً <b>Amina</b>،')
  })
})

describe('sendSignupConfirmation', () => {
  it('mints a signup link via Supabase admin and delivers it with Resend', async () => {
    const result = await sendSignupConfirmation({
      mode: 'signup',
      email: ' Teacher@Example.com ',
      password: 'Password123!',
      fullName: 'Amina',
      siteUrl: 'https://www.alhalaqa.com',
    })

    expect(result).toEqual({ ok: true, type: 'signup' })
    expect(mockGenerateLink).toHaveBeenCalledWith({
      type: 'signup',
      email: 'teacher@example.com',
      password: 'Password123!',
      options: {
        redirectTo: 'https://www.alhalaqa.com/welcome',
        data: { full_name: 'Amina', role: 'teacher' },
      },
    })
    expect(mockSendEmail).toHaveBeenCalledTimes(1)
    const payload = mockSendEmail.mock.calls[0][0]
    expect(payload).toMatchObject({
      from: 'الحلقة <noreply@alhalaqa.com>',
      to: 'teacher@example.com',
      subject: 'تأكيد بريدك الإلكتروني — الحلقة',
    })
    expect(payload.html).toContain('token_hash=tok-123')
    expect(payload.html).toContain('type=signup')
    expect(payload.html).toContain('next=%2Fwelcome')
    expect(payload.text).toContain('/auth/confirm?token_hash=tok-123&type=signup&next=%2Fwelcome')
  })

  it('returns already_registered for an existing confirmed email', async () => {
    mockGenerateLink.mockResolvedValue({
      data: null,
      error: {
        code: 'email_exists',
        message: 'A user with this email address has already been registered',
      },
    })

    const result = await sendSignupConfirmation({
      mode: 'signup',
      email: 'exists@example.com',
      password: 'Password123!',
      fullName: 'Test',
      siteUrl: 'https://www.alhalaqa.com',
    })

    expect(result).toEqual({ ok: false, code: 'already_registered' })
    expect(mockGenerateLink).toHaveBeenCalledTimes(1)
    expect(mockSendEmail).not.toHaveBeenCalled()
  })

  it('checks RESEND before creating a user or minting a link', async () => {
    mockGetResend.mockReturnValue(null)

    const result = await sendSignupConfirmation({
      mode: 'signup',
      email: 'new@example.com',
      password: 'Password123!',
      fullName: 'Test',
      siteUrl: 'https://www.alhalaqa.com',
    })

    expect(result).toEqual({ ok: false, code: 'config' })
    expect(mockGenerateLink).not.toHaveBeenCalled()
    expect(mockSendEmail).not.toHaveBeenCalled()
  })

  it('surfaces other Supabase link-generation failures', async () => {
    mockGenerateLink.mockResolvedValue({
      data: null,
      error: { code: 'unexpected_failure', message: 'Password should be at least 6 characters' },
    })

    const result = await sendSignupConfirmation({
      mode: 'signup',
      email: 'new@example.com',
      password: 'Password123!',
      fullName: 'Test',
      siteUrl: 'https://www.alhalaqa.com',
    })

    expect(result).toEqual({
      ok: false,
      code: 'link_failed',
      detail: 'Password should be at least 6 characters',
    })
    expect(mockGenerateLink).toHaveBeenCalledTimes(1)
    expect(mockSendEmail).not.toHaveBeenCalled()
  })

  it('resends a signup link for an unconfirmed email without touching the password', async () => {
    const result = await sendSignupConfirmation({
      mode: 'resend',
      email: 'teacher@example.com',
      siteUrl: 'https://www.alhalaqa.com',
    })

    expect(result).toEqual({ ok: true, type: 'signup' })
    expect(mockGenerateLink).toHaveBeenCalledWith({
      type: 'signup',
      email: 'teacher@example.com',
      password: '',
      options: { redirectTo: 'https://www.alhalaqa.com/welcome' },
    })
    expect(mockSendEmail).toHaveBeenCalledTimes(1)
    expect(mockSendEmail.mock.calls[0][0].html).toContain('type=signup')
  })

  it('resend reports not_found when the email has no account', async () => {
    mockGenerateLink.mockResolvedValue({
      data: null,
      error: { code: 'validation_failed', message: 'Signup requires a valid password' },
    })

    const result = await sendSignupConfirmation({
      mode: 'resend',
      email: 'missing@example.com',
      siteUrl: 'https://www.alhalaqa.com',
    })

    expect(result).toEqual({ ok: false, code: 'not_found' })
    expect(mockSendEmail).not.toHaveBeenCalled()
  })

  it('resend reports already_confirmed for a confirmed account', async () => {
    mockGenerateLink.mockResolvedValue({
      data: null,
      error: { code: 'email_exists', message: 'A user with this email address has already been registered' },
    })

    const result = await sendSignupConfirmation({
      mode: 'resend',
      email: 'confirmed@example.com',
      siteUrl: 'https://www.alhalaqa.com',
    })

    expect(result).toEqual({ ok: false, code: 'already_confirmed' })
    expect(mockSendEmail).not.toHaveBeenCalled()
  })

  it('allows an immediate retry after a Resend failure, then enforces cooldown', async () => {
    mockSendEmail
      .mockResolvedValueOnce({ data: null, error: { message: 'quota exceeded' } })
      .mockResolvedValueOnce({ data: { id: 'email-2' }, error: null })

    const first = await sendSignupConfirmation({
      mode: 'resend',
      email: 'teacher@example.com',
      siteUrl: 'https://www.alhalaqa.com',
    })
    expect(first).toEqual({ ok: false, code: 'send_failed', detail: 'quota exceeded' })

    const second = await sendSignupConfirmation({
      mode: 'resend',
      email: 'teacher@example.com',
      siteUrl: 'https://www.alhalaqa.com',
    })
    expect(second).toEqual({ ok: true, type: 'signup' })
    expect(mockSendEmail).toHaveBeenCalledTimes(2)

    const third = await sendSignupConfirmation({
      mode: 'resend',
      email: 'teacher@example.com',
      siteUrl: 'https://www.alhalaqa.com',
    })
    expect(third).toEqual({ ok: false, code: 'cooldown' })
    expect(mockSendEmail).toHaveBeenCalledTimes(2)
  })
})
