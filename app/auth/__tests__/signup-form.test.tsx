import { describe, it, expect, vi, beforeEach } from 'vitest'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'

const signUpMock = vi.fn()
const resendMock = vi.fn()

vi.mock('@/lib/auth-actions', () => ({
  signUp: (...args: any[]) => signUpMock(...args),
  resendSignupEmail: (...args: any[]) => resendMock(...args),
}))

async function fillForm() {
  fireEvent.change(screen.getByLabelText('الاسم'), { target: { value: 'Amina' } })
  fireEvent.change(screen.getByLabelText('البريد الإلكتروني'), {
    target: { value: 'amina@example.com' },
  })
  fireEvent.change(screen.getByLabelText('كلمة المرور'), {
    target: { value: 'Password123!' },
  })
}

describe('SignUpPage submission recovery', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
  })

  it('re-enables the form after a failed send and lets the user submit again', async () => {
    signUpMock.mockResolvedValueOnce({
      error: 'تعذّر إرسال رسالة التأكيد الآن. حاول مرة أخرى بعد قليل.',
    })
    signUpMock.mockResolvedValueOnce({
      success: true,
      needsEmailConfirm: true,
      email: 'amina@example.com',
    })

    const SignUpPage = (await import('@/app/auth/signup/page')).default
    render(<SignUpPage />)
    await fillForm()

    const submit = screen.getByRole('button', { name: /إنشاء حساب معلم/ })
    fireEvent.click(submit)

    await waitFor(() => {
      expect(screen.getByText(/تعذّر إرسال رسالة التأكيد/)).toBeInTheDocument()
    })
    expect(submit).not.toBeDisabled()

    fireEvent.click(submit)

    await waitFor(() => {
      expect(screen.getByText('تحقق من بريدك الإلكتروني')).toBeInTheDocument()
    })
    expect(signUpMock).toHaveBeenCalledTimes(2)
  })

  it('shows a connection error and re-enables the button when the action rejects', async () => {
    signUpMock.mockRejectedValueOnce(new Error('network down'))

    const SignUpPage = (await import('@/app/auth/signup/page')).default
    render(<SignUpPage />)
    await fillForm()

    const submit = screen.getByRole('button', { name: /إنشاء حساب معلم/ })
    fireEvent.click(submit)

    await waitFor(() => {
      expect(screen.getByText(/تعذّر الاتصال بالخادم/)).toBeInTheDocument()
    })
    expect(submit).not.toBeDisabled()
  })

  it('shows the check-email panel after a successful submit', async () => {
    signUpMock.mockResolvedValue({
      success: true,
      needsEmailConfirm: true,
      email: 'amina@example.com',
    })

    const SignUpPage = (await import('@/app/auth/signup/page')).default
    render(<SignUpPage />)
    await fillForm()
    fireEvent.click(screen.getByRole('button', { name: /إنشاء حساب معلم/ }))

    await waitFor(() => {
      expect(screen.getByText('تحقق من بريدك الإلكتروني')).toBeInTheDocument()
    })
    expect(screen.getByText('amina@example.com')).toBeInTheDocument()
  })

  it('times out a hanging action after 20 seconds and re-enables the button', async () => {
    vi.useFakeTimers()
    try {
      signUpMock.mockReturnValue(new Promise(() => {}))

      const SignUpPage = (await import('@/app/auth/signup/page')).default
      render(<SignUpPage />)
      await fillForm()

      const submit = screen.getByRole('button', { name: /إنشاء حساب معلم/ })
      fireEvent.click(submit)
      expect(submit).toBeDisabled()

      await act(async () => {
        await vi.advanceTimersByTimeAsync(20_000)
      })

      expect(screen.getByText(/تعذّر الاتصال بالخادم/)).toBeInTheDocument()
      expect(submit).not.toBeDisabled()
    } finally {
      vi.useRealTimers()
    }
  })
})
