'use server'

import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { requireUser } from '@/lib/action-context'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'
import { formatPhoneNumber, isValidPhoneNumber } from './phone-utils'
import { extractInstapayHandle, validateInstapayLink } from './instapay'
import { logActivity } from './log-activity'
import { getSiteUrl, authRedirectOrigin } from './auth-redirect'
import { normalizeFrequency, normalizeWeekday } from './billing-period'
import {
  sendSignupConfirmation,
  type SendSignupConfirmationResult,
} from './signup-confirmation'
import { checkSignupRateLimit, getClientIp } from './signup-rate-limit'

/**
 * Prefer the actual request host over env vars. NEXT_PUBLIC_SITE_URL on
 * Vercel is a write-only secret here, so a wrong/stale value would silently
 * make Supabase fall back to the Site URL root (losing /auth/callback?next=).
 * Deriving from headers guarantees redirectTo matches the domain served.
 */
async function getRequestSiteUrl(): Promise<string> {
  try {
    const h = await headers()
    const host = h.get('x-forwarded-host') ?? h.get('host')
    const proto = h.get('x-forwarded-proto') ?? 'https'
    // Canonicalize the pay alias → www: Supabase silently drops a redirect_to
    // whose host isn't in the allowlist (falls back to the Site URL root).
    if (host) return authRedirectOrigin(`${proto}://${host}`)
  } catch {
    // fall through to env-based URL
  }
  return getSiteUrl()
}

async function getRequestIp(): Promise<string> {
  try {
    return getClientIp(await headers())
  } catch {
    return 'unknown'
  }
}

function translateAuthError(message: string): string {
  const map: Record<string, string> = {
    'Invalid login credentials': 'البريد الإلكتروني أو كلمة المرور غير صحيحة',
    'Email not confirmed': 'البريد الإلكتروني غير مؤكد',
    'User already registered': 'هذا البريد مسجل بالفعل',
    'Email already registered': 'هذا البريد مسجل بالفعل',
    'Invalid email or password': 'البريد الإلكتروني أو كلمة المرور غير صحيحة',
    'Rate limit exceeded': 'طلبات كثيرة جداً، حاول لاحقاً',
    'Password should be at least 6 characters': 'كلمة المرور يجب أن تكون 8 أحرف على الأقل',
    'Email link is invalid or expired': 'رابط البريد الإلكتروني غير صالح أو منتهي الصلاحية',
    'User not found': 'المستخدم غير موجود',
    'Weak password': 'كلمة المرور ضعيفة جداً',
    'Password is known to be weak and easy to guess, please pick a stronger password.':
      'كلمة المرور ضعيفة جداً، اختر كلمة مرور أقوى',
    'New password should be different from the old password': 'كلمة المرور الجديدة يجب أن تختلف عن القديمة',
    'Error sending confirmation email': 'تعذّر إرسال رسالة التأكيد الآن. حاول مرة أخرى بعد قليل.',
    'Unable to validate email address: invalid format': 'البريد الإلكتروني غير صالح',
  }
  if (map[message]) return map[message]
  const lower = (message || '').toLowerCase()
  if (lower.includes('error sending') || lower.includes('smtp') || lower.includes('send email')) {
    return 'تعذّر إرسال الرسالة الآن. حاول مرة أخرى بعد قليل.'
  }
  if (lower.includes('rate limit') || lower.includes('too many') || lower.includes('too many requests')) {
    return 'طلبات كثيرة جداً — انتظر 5 دقائق ثم حاول مجدداً'
  }
  if (lower.includes('already confirmed') || lower.includes('already been confirmed')) {
    return 'هذا البريد مؤكد بالفعل — سجل الدخول مباشرة'
  }
  if (lower.includes('email not confirmed')) {
    return 'البريد الإلكتروني غير مؤكد — تحقق من بريدك أولاً'
  }
  return message
}

const COMMON_WEAK_PASSWORDS = [
  '12345678', '123456789', '1234567890', 'password', 'Password1',
  'admin', 'admin123', 'qwerty', 'abc123', 'letmein', 'welcome',
  'monkey', 'dragon', 'master', 'login', 'princess', 'football',
  'shadow', 'sunshine', 'trustno1', 'iloveyou', 'batman',
  'access', 'hello', 'charlie', 'donald', 'password1', 'Password123',
]

function validatePasswordStrength(password: string): string | null {
  if (password.length < 8) {
    return 'كلمة المرور يجب أن تكون 8 أحرف على الأقل'
  }
  if (COMMON_WEAK_PASSWORDS.includes(password.toLowerCase())) {
    return 'كلمة المرور ضعيفة جداً، اختر كلمة مرور أقوى'
  }
  if (!/[A-Z]/.test(password)) {
    return 'كلمة المرور يجب أن تحتوي على حرف كبير (A-Z)'
  }
  if (!/[a-z]/.test(password)) {
    return 'كلمة المرور يجب أن تحتوي على حرف صغير (a-z)'
  }
  if (!/[0-9]/.test(password)) {
    return 'كلمة المرور يجب أن تحتوي على رقم'
  }
  return null
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function signupFailureMessage(result: Extract<SendSignupConfirmationResult, { ok: false }>): string {
  if (result.code === 'cooldown') return 'انتظر دقيقة قبل طلب رسالة جديدة.'
  if (result.code === 'not_found') {
    return 'لا يوجد حساب بهذا البريد الإلكتروني. أنشئ حساباً جديداً أولاً.'
  }
  if (result.code === 'link_failed') {
    if (result.detail) {
      const translated = translateAuthError(result.detail)
      if (translated !== result.detail) return translated
    }
    return 'تعذّر إنشاء الحساب الآن. تحقق من البيانات وحاول مرة أخرى.'
  }
  return 'تعذّر إرسال رسالة التأكيد الآن. حاول مرة أخرى بعد قليل، أو تواصل معنا إذا استمرت المشكلة.'
}

export async function signUp(formData: FormData) {
  const email = String(formData.get('email') ?? '').trim().toLowerCase()
  const password = String(formData.get('password') ?? '')
  const fullName = String(formData.get('fullName') ?? '').trim()

  if (!EMAIL_RE.test(email)) {
    return { error: 'بريد إلكتروني غير صالح' }
  }

  const passwordError = validatePasswordStrength(password)
  if (passwordError) {
    return { error: passwordError }
  }

  const ipLimit = checkSignupRateLimit('signup', await getRequestIp())
  if (!ipLimit.allowed) {
    return { error: translateAuthError('Rate limit exceeded') }
  }

  const siteUrl = await getRequestSiteUrl()

  try {
    // Supabase mints the user + one-time link; our Resend account delivers it.
    // This keeps signup independent of Supabase's own SMTP, which was failing
    // with "Error sending confirmation email".
    const result = await sendSignupConfirmation({
      mode: 'signup',
      email,
      password,
      fullName,
      siteUrl,
    })

    if (!result.ok) {
      console.error('[auth/signup] confirmation email failed:', result.code, result.detail || '')
      if (result.code === 'already_registered' || result.code === 'already_confirmed') {
        return { error: translateAuthError('User already registered'), emailTaken: true }
      }
      return { error: signupFailureMessage(result) }
    }

    return { success: true, needsEmailConfirm: true, email }
  } catch (err: any) {
    console.error('[auth/signup] unexpected failure:', err?.message || 'unknown')
    return { error: signupFailureMessage({ ok: false, code: 'send_failed' }) }
  }
}

/**
 * Resend the signup confirmation / sign-in link. The 5-minute cooldown is
 * enforced client-side (see signup page); the server keeps a short best-effort
 * per-email guard before calling Resend plus a per-IP throttle before any
 * Supabase admin call.
 */
export async function resendSignupEmail(email: string) {
  const clean = String(email || '').trim().toLowerCase()
  if (!EMAIL_RE.test(clean)) {
    return { error: 'بريد إلكتروني غير صالح' }
  }

  const ipLimit = checkSignupRateLimit('resend', await getRequestIp())
  if (!ipLimit.allowed) {
    return { error: translateAuthError('Rate limit exceeded') }
  }

  const siteUrl = await getRequestSiteUrl()

  try {
    const result = await sendSignupConfirmation({
      mode: 'resend',
      email: clean,
      siteUrl,
    })

    if (!result.ok) {
      console.error('[auth/resend] confirmation email failed:', result.code, result.detail || '')
      if (result.code === 'already_confirmed' || result.code === 'already_registered') {
        return { error: translateAuthError('already confirmed') }
      }
      return { error: signupFailureMessage(result) }
    }

    return { success: true }
  } catch (err: any) {
    console.error('[auth/resend] unexpected failure:', err?.message || 'unknown')
    return { error: signupFailureMessage({ ok: false, code: 'send_failed' }) }
  }
}

export async function signIn(formData: FormData) {
  const supabase = await createClient()

  const email = formData.get('email') as string
  const password = formData.get('password') as string

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })

  if (error) {
    return { error: translateAuthError(error.message) }
  }

  const user = data.user
  if (user) {
    // Reads stay on the anon client (read-own RLS); the create goes through
    // service so no anon-key write remains (#25).
    let { data: teacher } = await supabase
      .from('teachers')
      .select('default_monthly_price')
      .eq('profile_id', user.id)
      .maybeSingle()

    if (!teacher) {
      const { data: newTeacher, error: createError } = await createServiceClient()
        .from('teachers')
        .insert({ profile_id: user.id })
        .select('default_monthly_price')
        .single()

      if (createError) {
        console.error('Failed to create teacher record:', createError)
      } else {
        teacher = newTeacher
      }
    }

    if (!teacher || !teacher.default_monthly_price || Number(teacher.default_monthly_price) === 0) {
      revalidatePath('/', 'layout')
      redirect('/welcome')
    }
  }

  revalidatePath('/', 'layout')
  redirect('/dashboard')
}

export async function signInWithGoogle() {
  const supabase = await createClient()
  const siteUrl = await getRequestSiteUrl()

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${siteUrl}/auth/callback?next=/welcome`,
    },
  })

  if (error) {
    return { error: translateAuthError(error.message) }
  }

  if (data.url) {
    redirect(data.url)
  }

  return { error: 'تعذر بدء تسجيل الدخول عبر Google، حاول مرة أخرى' }
}

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  revalidatePath('/', 'layout')
  redirect('/')
}

export async function getUser() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  return user
}

export async function getUserProfile() {
  const ctx = await requireUser()
  if ('error' in ctx) return null
  const { user, supabase } = ctx

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  return profile
}

export async function updateUserProfile(formData: FormData) {
  const ctx = await requireUser()
  if ('error' in ctx) return ctx
  const { user, service } = ctx

  const rawPhone = formData.get('phone') as string
  const fullName = formData.get('full_name') as string

  const phone = rawPhone ? formatPhoneNumber(rawPhone) : null

  if (phone && !isValidPhoneNumber(phone)) {
    return { error: 'يرجى إدخال رقم هاتف مصري أو سعودي صحيح (مثال: 01012345678 أو 0512345678)' }
  }

  // Service write scoped to the caller's own row (#25: no anon-key writes).
  const { error } = await service
    .from('profiles')
    .update({
      phone: phone || null,
      full_name: fullName,
    })
    .eq('id', user.id)

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/dashboard/settings')
  return { success: true }
}

export async function updateTeacherSettings(formData: FormData) {
  const ctx = await requireUser()
  if ('error' in ctx) return ctx
  const { user, service } = ctx

  const defaultMonthlyPrice = Number(formData.get('default_monthly_price')) || 0
  const rawLink = ((formData.get('instapay_link') as string) || '').trim()

  let instapayLink: string | null = null
  if (rawLink !== '') {
    const linkCheck = validateInstapayLink(rawLink)
    if (!linkCheck.ok) return { error: linkCheck.error }
    instapayLink = linkCheck.normalized
  }

  // The handle is derived from the share link — never asked for separately.
  // A non-parseable path leaves it null; the link itself is already validated.
  const instapayHandle = instapayLink ? extractInstapayHandle(instapayLink) : null

  const { error } = await service
    .from('teachers')
    .upsert(
      {
        profile_id: user.id,
        default_monthly_price: defaultMonthlyPrice,
        instapay_link: instapayLink,
        instapay_handle: instapayHandle,
      },
      { onConflict: 'profile_id' },
    )

  if (error) return { error: error.message }

  await logActivity({
    actionType: 'teacher_settings_update',
    entityType: 'teacher',
    details: { default_monthly_price: defaultMonthlyPrice, instapay_link: instapayLink, instapay_handle: instapayHandle },
  })

  revalidatePath('/dashboard/settings')
  // A parent mid-flow should see the payment button on their next pay-screen
  // load once the teacher adds a method.
  revalidatePath('/pay')
  return { success: true }
}

/**
 * Onboarding step 1 (/welcome): billing basics — per-cycle price, billing
 * frequency. Next-due defaults stay systemic (1st of next month, stated in
 * UI) and InstaPay moves to step 2. Currency is fixed to EGP and payment_day
 * is legacy — neither is read here even if a stale form posts one.
 */
export async function completeOnboarding(formData: FormData) {
  const ctx = await requireUser()
  if ('error' in ctx) return ctx
  const { user, service } = ctx

  const defaultMonthlyPrice = Number(formData.get('default_monthly_price')) || 0
  const defaultFrequency = normalizeFrequency(formData.get('default_frequency') as string | null)
  const defaultWeekday = normalizeWeekday(formData.get('default_weekday'))

  if (defaultFrequency !== 'monthly' && defaultWeekday === null) {
    return { error: 'اختر يوم الأسبوع الذي تُدفع فيه الرسوم.' }
  }

  const { error } = await service
    .from('teachers')
    .upsert(
      {
        profile_id: user.id,
        default_monthly_price: defaultMonthlyPrice,
        default_frequency: defaultFrequency,
        default_weekday: defaultFrequency === 'monthly' ? null : defaultWeekday,
      },
      { onConflict: 'profile_id' },
    )

  if (error) return { error: error.message }

  await logActivity({
    actionType: 'onboarding_complete',
    entityType: 'teacher',
    details: {
      default_monthly_price: defaultMonthlyPrice,
      default_frequency: defaultFrequency,
      default_weekday: defaultFrequency === 'monthly' ? null : defaultWeekday,
    },
  })

  revalidatePath('/', 'layout')
  redirect('/welcome/instapay')
}

/**
 * Onboarding step 2 (/welcome/instapay): InstaPay contract, fully optional —
 * blanks skip (set later from Settings). Invalid links are rejected with an
 * explanation. The handle is derived from the link, never entered by hand.
 * Always finishes to the dashboard.
 */
export async function completeInstapayOnboarding(formData: FormData) {
  const ctx = await requireUser()
  if ('error' in ctx) return ctx
  const { user, service } = ctx

  const rawLink = ((formData.get('instapay_link') as string) || '').trim()

  let instapayLink: string | null = null
  if (rawLink !== '') {
    const linkCheck = validateInstapayLink(rawLink)
    if (!linkCheck.ok) return { error: linkCheck.error }
    instapayLink = linkCheck.normalized
  }

  const instapayHandle = instapayLink ? extractInstapayHandle(instapayLink) : null

  const { error } = await service
    .from('teachers')
    .upsert(
      {
        profile_id: user.id,
        ...(instapayLink ? { instapay_link: instapayLink } : {}),
        ...(instapayHandle ? { instapay_handle: instapayHandle } : {}),
      },
      { onConflict: 'profile_id' },
    )

  if (error) return { error: error.message }

  revalidatePath('/', 'layout')
  redirect('/dashboard')
}

export async function resetPasswordForEmail(formData: FormData) {
  const supabase = await createClient()
  const email = formData.get('email') as string

  const siteUrl = await getRequestSiteUrl()

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${siteUrl}/auth/update-password`,
  })

  if (error) {
    return { error: translateAuthError(error.message) }
  }

  return { success: true }
}

export async function updateUserPassword(formData: FormData) {
  const supabase = await createClient()
  const password = formData.get('password') as string
  const confirmPassword = formData.get('confirmPassword') as string

  if (password !== confirmPassword) {
    return { error: 'كلمات المرور غير متطابقة' }
  }

  const passwordError = validatePasswordStrength(password)
  if (passwordError) {
    return { error: passwordError }
  }

  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'انتهت صلاحية رابط التعيين. اطلب رابطاً جديداً من صفحة نسيت كلمة المرور.' }
  }

  const { error } = await supabase.auth.updateUser({
    password: password,
  })

  if (error) {
    return { error: translateAuthError(error.message) }
  }

  revalidatePath('/', 'layout')
  redirect('/dashboard')
}
