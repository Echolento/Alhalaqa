import { getResend } from '@/lib/email-actions'
import { createServiceClient } from '@/lib/supabase/service'

/**
 * Signup confirmation mail goes through our own Resend account instead of
 * Supabase's built-in SMTP. Supabase only mints the one-time link; we build the
 * /auth/confirm URL and send it from the verified alhalaqa.com sender, so a
 * mailer outage or rate limit on the Supabase side cannot block signup.
 */

export type SignupLinkType = 'signup'

export type SendSignupConfirmationResult =
  | { ok: true; type: SignupLinkType; throttled?: boolean }
  | {
      ok: false
      code:
        | 'not_found'
        | 'already_registered'
        | 'already_confirmed'
        | 'cooldown'
        | 'config'
        | 'send_failed'
        | 'link_failed'
      detail?: string
    }

const FROM = 'الحلقة <noreply@alhalaqa.com>'
const SUBJECT = 'تأكيد بريدك الإلكتروني — الحلقة'
const RESUMABLE_COOLDOWN_MS = 60_000

// Best-effort server-side guard so a direct call cannot spam Resend. The
// client adds its own 5-minute resend cooldown.
const lastSentAt = new Map<string, number>()

/** Test helper: clear the in-memory per-email cooldown. */
export function resetSignupConfirmationCooldown() {
  lastSentAt.clear()
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function isExistingConfirmedError(
  error: { message?: string; code?: string } | null | undefined,
): boolean {
  const message = (error?.message || '').toLowerCase()
  const code = (error?.code || '').toLowerCase()
  return (
    code.includes('email_exists') ||
    code.includes('user_already_exists') ||
    (message.includes('already') &&
      (message.includes('registered') || message.includes('confirmed')))
  )
}

/** A resend against an unknown email fails signup password validation. */
function isMissingPasswordError(error: { message?: string; code?: string } | null | undefined): boolean {
  const message = (error?.message || '').toLowerCase()
  return message.includes('requires a valid password')
}

export function buildSignupConfirmUrl(params: {
  siteUrl: string
  tokenHash: string
  type: SignupLinkType
}): string {
  const url = new URL('/auth/confirm', params.siteUrl)
  url.searchParams.set('token_hash', params.tokenHash)
  url.searchParams.set('type', params.type)
  url.searchParams.set('next', '/welcome')
  return url.toString()
}

export function buildSignupEmail(params: {
  confirmUrl: string
  fullName?: string
}): { html: string; text: string } {
  const href = escapeHtml(params.confirmUrl)
  const name = (params.fullName || '').trim()
  const greeting = name ? `مرحباً ${escapeHtml(name)}،` : 'مرحباً،'
  const plainGreeting = name ? `مرحباً ${name}،` : 'مرحباً،'

  const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
  <body style="margin:0;padding:24px 12px;background:#f7f9f8;font-family:'Segoe UI',Tahoma,Arial,sans-serif;color:#1f2d2b;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #e3e9e7;border-radius:10px;">
      <tr>
        <td style="padding:28px 26px 8px;text-align:right;">
          <p style="margin:0 0 18px;font-size:20px;font-weight:700;color:#0f766e;">الحلقة</p>
          <h1 style="margin:0 0 14px;font-size:22px;line-height:1.5;color:#1f2d2b;">أهلاً بك في الحلقة</h1>
          <p style="margin:0 0 10px;font-size:15px;line-height:1.9;color:#3f4f4c;">${greeting}</p>
          <p style="margin:0 0 22px;font-size:15px;line-height:1.9;color:#3f4f4c;">
            وصلتك هذه الرسالة لتأكيد بريدك الإلكتروني وفتح حسابك في الحلقة. اضغط الزر التالي لإتمام الخطوة.
          </p>
        </td>
      </tr>
      <tr>
        <td style="padding:0 26px 22px;text-align:right;">
          <a href="${href}" style="display:inline-block;background:#0f766e;color:#ffffff;text-decoration:none;font-size:15px;font-weight:700;padding:13px 26px;border-radius:6px;">تأكيد البريد الإلكتروني</a>
        </td>
      </tr>
      <tr>
        <td style="padding:0 26px 24px;text-align:right;">
          <p style="margin:0 0 8px;font-size:13px;line-height:1.8;color:#5c6b68;">إذا لم يعمل الزر، انسخ هذا الرابط وافتحه في متصفحك:</p>
          <p style="margin:0 0 20px;font-size:12px;line-height:1.7;word-break:break-all;"><a href="${href}" style="color:#0f766e;">${href}</a></p>
          <p style="margin:0;font-size:12px;line-height:1.8;color:#6b7a77;">
            الرابط يُستخدم مرة واحدة. إذا لم تطلب إنشاء حساب في الحلقة، يمكنك تجاهل هذه الرسالة.
          </p>
        </td>
      </tr>
      <tr>
        <td style="padding:16px 26px;border-top:1px solid #edf1f0;text-align:right;font-size:12px;color:#7a8885;">
          الحلقة — أدوات لأكاديميات وحلقات القرآن الكريم
        </td>
      </tr>
    </table>
  </body>
</html>`

  const text = `${plainGreeting}

وصلتك هذه الرسالة لتأكيد بريدك الإلكتروني وفتح حسابك في الحلقة.
افتح الرابط التالي:
${params.confirmUrl}

الرابط يُستخدم مرة واحدة. إذا لم تطلب إنشاء حساب في الحلقة، يمكنك تجاهل هذه الرسالة.

الحلقة — أدوات لأكاديميات وحلقات القرآن الكريم`

  return { html, text }
}

export async function sendSignupConfirmation(params: {
  mode: 'signup' | 'resend'
  email: string
  siteUrl: string
  password?: string
  fullName?: string
}): Promise<SendSignupConfirmationResult> {
  const email = params.email.trim().toLowerCase()
  const now = Date.now()
  for (const [key, at] of lastSentAt) {
    if (now - at >= RESUMABLE_COOLDOWN_MS) lastSentAt.delete(key)
  }
  const last = lastSentAt.get(email) || 0
  if (now - last < RESUMABLE_COOLDOWN_MS) {
    if (params.mode === 'resend') return { ok: false, code: 'cooldown' }
    // A double submit during the same window already has a fresh message.
    return { ok: true, type: 'signup', throttled: true }
  }

  // Check the sender before minting anything: a missing RESEND key must never
  // leave a newly created account behind.
  const resend = getResend()
  if (!resend) {
    console.error('[signup-confirmation] RESEND is not configured')
    return { ok: false, code: 'config' }
  }

  let generated
  try {
    const service = createServiceClient()
    const redirectTo = `${params.siteUrl}/welcome`

    // Both a fresh signup and a resend use type 'signup':
    // - a new email creates the account with the chosen password;
    // - an existing *unconfirmed* user gets a fresh confirmation token and
    //   keeps their password intact (Supabase admin generateLink supports this);
    // - an existing *confirmed* user returns email_exists.
    // Resend passes an empty password so an unknown email can never be created.
    generated = await service.auth.admin.generateLink({
      type: 'signup',
      email,
      password: params.mode === 'resend' ? '' : params.password || '',
      options:
        params.mode === 'resend'
          ? { redirectTo }
          : {
              redirectTo,
              data: { full_name: params.fullName || '', role: 'teacher' },
            },
    })
  } catch (err: any) {
    console.error('[signup-confirmation] generateLink threw:', err?.message || 'unknown')
    return { ok: false, code: 'config' }
  }

  const linkType: SignupLinkType = 'signup'

  if (generated.error) {
    const detail = generated.error.message || 'generateLink failed'
    if (isExistingConfirmedError(generated.error)) {
      return {
        ok: false,
        code: params.mode === 'resend' ? 'already_confirmed' : 'already_registered',
      }
    }
    if (params.mode === 'resend' && isMissingPasswordError(generated.error)) {
      return { ok: false, code: 'not_found' }
    }
    console.error('[signup-confirmation] generateLink failed:', detail)
    return { ok: false, code: 'link_failed', detail }
  }

  const tokenHash = generated.data?.properties?.hashed_token
  if (!tokenHash) {
    console.error('[signup-confirmation] generateLink returned no token_hash')
    return { ok: false, code: 'link_failed' }
  }

  const confirmUrl = buildSignupConfirmUrl({
    siteUrl: params.siteUrl,
    tokenHash,
    type: linkType,
  })
  const { html, text } = buildSignupEmail({
    confirmUrl,
    fullName: params.fullName,
  })

  try {
    const { error } = await resend.emails.send({
      from: FROM,
      to: email,
      subject: SUBJECT,
      html,
      text,
    })
    if (error) {
      console.error('[signup-confirmation] Resend failed:', error.message)
      return { ok: false, code: 'send_failed', detail: error.message }
    }
  } catch (err: any) {
    console.error('[signup-confirmation] Resend threw:', err?.message || 'unknown')
    return { ok: false, code: 'send_failed' }
  }

  lastSentAt.set(email, now)
  return { ok: true, type: linkType }
}
