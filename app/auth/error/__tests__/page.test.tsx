import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import AuthErrorPage from '@/app/auth/error/page'
import { PAY_ENTRY_URL } from '@/lib/pay-host'

async function renderError(params: { reason?: string; next?: string; type?: string }) {
  const ui = await AuthErrorPage({ searchParams: Promise.resolve(params) })
  return render(ui)
}

describe('AuthErrorPage recovery links', () => {
  it('sends an expired signup confirmation back to signup', async () => {
    await renderError({ reason: 'confirm_failed', next: '/welcome', type: 'signup' })
    const retry = screen.getByRole('link', { name: 'إعادة إرسال رابط التأكيد' })
    expect(retry).toHaveAttribute('href', '/auth/signup')
  })

  it('defaults a confirm failure without type to signup for teachers', async () => {
    await renderError({ reason: 'confirm_failed', next: '/welcome' })
    expect(screen.getByRole('link', { name: 'إعادة إرسال رابط التأكيد' })).toHaveAttribute(
      'href',
      '/auth/signup',
    )
  })

  it('keeps an expired recovery link on the password-reset path', async () => {
    await renderError({
      reason: 'confirm_failed',
      next: '/auth/update-password',
      type: 'recovery',
    })
    expect(screen.getByRole('link', { name: 'طلب رابط جديد' })).toHaveAttribute(
      'href',
      '/auth/forgot-password',
    )
    expect(screen.getByText(/أو اطلب رابطاً جديداً/)).toBeInTheDocument()
  })

  it('detects recovery from next even when the type param is absent', async () => {
    await renderError({ reason: 'confirm_failed', next: '/auth/update-password' })
    expect(screen.getByRole('link', { name: 'طلب رابط جديد' })).toHaveAttribute(
      'href',
      '/auth/forgot-password',
    )
  })

  it('keeps payer flows on the pay entry', async () => {
    await renderError({ reason: 'confirm_failed', next: '/pay?token=abc', type: 'magiclink' })
    expect(screen.getByRole('link', { name: 'العودة والمحاولة من جديد' })).toHaveAttribute(
      'href',
      `${PAY_ENTRY_URL}/pay?token=abc`,
    )
  })
})
