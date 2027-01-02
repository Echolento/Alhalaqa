import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { StudentProfile } from '@/components/dashboard/student-profile'
import { updateStudentDueDate } from '@/lib/student-actions'
import { REMIND_COPY } from '@/lib/remind-copy'
import type { DashboardStudent } from '@/lib/types'

vi.mock('@/lib/payment-actions', () => ({
  toggleStudentPayment: vi.fn(() => ({ success: true })),
  updateStudentMonthlyPrice: vi.fn(() => ({ success: true })),
}))
vi.mock('@/lib/student-actions', () => ({
  updateStudent: vi.fn(() => ({ success: true })),
  deleteStudent: vi.fn(() => ({ success: true })),
  updateStudentDueDate: vi.fn(() => ({ success: true })),
}))

const student: DashboardStudent = { id: 's1', full_name: 'أحمد علي', name: 'أحمد علي', phone: '+201234567890', monthly_price: 100, next_due_date: '2026-10-01', paymentState: 'paid' }
const payments = [
  { student_id: 's1', month: '2025-06-01', paid: true, amount_paid: 100, paid_at: '2025-06-03T00:00:00Z' },
  { student_id: 's1', month: '2025-05-01', paid: true, amount_paid: 100, paid_at: '2025-05-02T00:00:00Z' },
]

describe('StudentProfile', () => {
  it('header mirrors green/red status', () => {
    const { container } = render(<StudentProfile student={student} payments={payments} month="2025-06-01" />)
    expect(screen.getAllByText('أحمد علي').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('مدفوع').length).toBeGreaterThanOrEqual(1)
    expect(container.querySelector('[class*="bg-emerald-50"]')).toBeInTheDocument()
  })

  it('every feature is its own row with obvious edit button', () => {
    render(<StudentProfile student={student} payments={payments} month="2025-06-01" />)
    for (const label of ['الاسم', REMIND_COPY.payerPhoneRowLabel, 'الاشتراك الشهري', 'تاريخ الاستحقاق', 'سجل المدفوعات']) {
      expect(screen.getByText(label)).toBeInTheDocument()
    }
    // one تعديل per editable row (name, phone, price, due date)
    expect(screen.getAllByText('تعديل').length).toBeGreaterThanOrEqual(4)
  })

  it('opens the due date edit dialog from the due date row and saves the picked date', async () => {
    render(<StudentProfile student={student} payments={payments} month="2025-06-01" />)
    fireEvent.click(screen.getByLabelText('تعديل تاريخ الاستحقاق'))
    expect(screen.getByText('تعديل تاريخ الاستحقاق')).toBeInTheDocument()
    const input = screen.getByLabelText('تاريخ الاستحقاق')
    fireEvent.change(input, { target: { value: '2027-02-15' } })
    fireEvent.click(screen.getByRole('button', { name: 'حفظ' }))
    await waitFor(() => {
      expect(updateStudentDueDate).toHaveBeenCalledWith('s1', '2027-02-15')
    })
  })

  it('history lists past months + delete confirm exists', () => {
    render(<StudentProfile student={student} payments={payments} month="2025-06-01" />)
    expect(screen.getAllByText('حذف الطالب').length).toBeGreaterThanOrEqual(1)
    fireEvent.click(screen.getAllByText('حذف الطالب')[1])
    expect(screen.getByText('تأكيد الحذف')).toBeInTheDocument()
  })

  it('an awaiting-start student reads "لم يبدأ بعد", not paid', () => {
    render(
      <StudentProfile
        student={{
          ...student,
          paymentState: 'awaiting_start',
          next_due_date: '2026-11-01',
          starts_on: '2026-11-01',
        }}
        payments={[]}
        month="2026-10-01"
      />,
    )
    expect(screen.getByText('لم يبدأ بعد')).toBeInTheDocument()
    expect(screen.queryByText('مدفوع')).not.toBeInTheDocument()
  })

  it('awaiting-start claimed student gets no empty actions card', () => {
    render(
      <StudentProfile
        student={{
          ...student,
          paymentState: 'awaiting_start',
          starts_on: '2026-11-01',
          next_due_date: '2026-11-01',
          claimed_by: 'payer-1',
        }}
        payments={[]}
        month="2026-10-01"
      />,
    )
    expect(screen.queryByText(REMIND_COPY.inviteButtonLabel)).not.toBeInTheDocument()
    expect(screen.queryByText(REMIND_COPY.remindButtonLabel)).not.toBeInTheDocument()
    expect(screen.queryByText('مراجعة الإيصال')).not.toBeInTheDocument()
  })

  it('routes a pending student to the receipt instead of a blind mark-paid', () => {
    render(
      <StudentProfile
        student={{
          ...student,
          paymentState: 'pending',
          pendingProofId: 'p1',
          next_due_date: '2026-10-01',
        }}
        payments={[]}
        month="2026-10-01"
      />,
    )
    const cta = screen.getAllByText('مراجعة الإيصال')[0].closest('a')
    expect(cta).toHaveAttribute('href', '/dashboard/unpaid?student=s1&receipt=p1')
    expect(screen.queryByText('تحديد كمدفوع')).not.toBeInTheDocument()
  })

  it('payment log leads with the actual paid date, not the due-period key', async () => {
    render(
      <StudentProfile
        student={student}
        payments={[
          {
            student_id: 's1',
            month: '2027-01-01',
            paid: true,
            amount_paid: 100,
            paid_at: '2026-12-30T10:00:00Z',
          },
        ]}
        month="2027-01-01"
      />,
    )
    const paidDate = await screen.findByText('٣٠ ديسمبر ٢٠٢٦')
    const row = paidDate.parentElement?.parentElement
    expect(row?.textContent?.startsWith('٣٠ ديسمبر ٢٠٢٦')).toBe(true)
    expect(row?.textContent).toContain('الفترة: 2027-01-01')
    expect(row?.textContent).toContain('مدفوع')
  })

  it('payment log falls back to the period key when paid_at is cleared', async () => {
    render(
      <StudentProfile
        student={student}
        payments={[
          {
            student_id: 's1',
            month: '2026-12-01',
            paid: false,
            amount_paid: 0,
            paid_at: null,
          },
        ]}
        month="2026-12-01"
      />,
    )
    expect(screen.getByText('2026-12-01')).toBeInTheDocument()
    expect(screen.queryByText(/الفترة:/)).not.toBeInTheDocument()
    expect(screen.getAllByText('لم يدفع').length).toBeGreaterThanOrEqual(1)
  })

  it('payment log shows paid_at and period side by side for every paid row', async () => {
    render(
      <StudentProfile
        student={student}
        payments={[
          {
            student_id: 's1',
            month: '2027-01-01',
            paid: true,
            amount_paid: 100,
            paid_at: '2026-12-28T10:00:00Z',
          },
          {
            student_id: 's1',
            month: '2026-12-01',
            paid: true,
            amount_paid: 100,
            paid_at: '2026-12-02T10:00:00Z',
          },
        ]}
        month="2027-01-01"
      />,
    )
    expect(await screen.findByText('٢٨ ديسمبر ٢٠٢٦')).toBeInTheDocument()
    expect(await screen.findByText('٢ ديسمبر ٢٠٢٦')).toBeInTheDocument()
    expect(screen.getByText(/2027-01-01/)).toBeInTheDocument()
    expect(screen.getByText(/2026-12-01/)).toBeInTheDocument()
  })

  it('shows the previous-period-paid badge when the previous cycle settled', () => {

    render(
      <StudentProfile
        student={{ ...student, paidLastPeriod: true }}
        payments={payments}
        month="2025-06-01"
      />,
    )
    expect(screen.getByTestId('profile-paid-last-period')).toHaveTextContent('الفترة السابقة مدفوعة')
  })
})
