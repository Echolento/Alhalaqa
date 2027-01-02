import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

const { sendMock } = vi.hoisted(() => ({
  sendMock: vi.fn(async (_payload: { html?: string; subject?: string }) => ({ error: null })),
}))

vi.mock('resend', () => ({
  Resend: class {
    emails = { send: sendMock }
  },
}))

describe('sendOverdueEmail', () => {
  const originalKey = process.env.RESEND

  beforeEach(() => {
    vi.resetModules()
    sendMock.mockClear()
    process.env.RESEND = 'test-key'
  })

  afterEach(() => {
    if (originalKey === undefined) delete process.env.RESEND
    else process.env.RESEND = originalKey
  })

  it('escapes student and teacher names so roster HTML cannot render in the email', async () => {
    const { sendOverdueEmail } = await import('@/lib/email-actions')
    const evilName = '<a href="https://evil.test">اضغط</a><img src=x onerror=alert(1)>'
    const res = await sendOverdueEmail({
      to: 'teacher@example.com',
      teacherName: '<b>الشيخ</b>',
      overdueNames: [evilName, 'سارة علي'],
    })

    expect(res).toEqual({ sent: true })
    const html = String(sendMock.mock.calls[0]?.[0]?.html ?? '')

    expect(html).not.toContain('<a href="https://evil.test">')
    expect(html).not.toContain('<img src=x')
    expect(html).not.toContain('<b>الشيخ</b>')
    expect(html).toContain('&lt;a href=&quot;https://evil.test&quot;&gt;اضغط&lt;/a&gt;')
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;')
    expect(html).toContain('&lt;b&gt;الشيخ&lt;/b&gt;')
    // Plain Arabic names still render normally.
    expect(html).toContain('سارة علي')
  })
})
