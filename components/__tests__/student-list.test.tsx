import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { StudentList } from '@/components/dashboard/student-list'
import { toggleStudentPayment } from '@/lib/payment-actions'
import type { DashboardStudent } from '@/lib/types'

vi.mock('@/lib/payment-actions', () => ({
  toggleStudentPayment: vi.fn(() => ({ success: true })),
}))

vi.mock('@/lib/student-actions', () => ({
  addStudent: vi.fn(() => ({ success: true })),
  addMultipleStudents: vi.fn(() => ({ success: true })),
}))

const students: DashboardStudent[] = [
  { id: 's1', full_name: 'أحمد علي', monthly_price: 100, payment_day: 5, paymentState: 'paid' },
  { id: 's2', full_name: 'محمد حسن', monthly_price: 200, payment_day: 10, paymentState: 'unpaid' },
]
const payments = [{ student_id: 's1', paid: true, amount_paid: 100 }]

const props = {
  students,
  payments,
  month: '2025-06',
  shareEntryDefaultOpen: true,
}

describe('StudentList (merged home)', () => {
  it('renders search + add entry points', () => {
    render(<StudentList {...props} />)
    expect(screen.getByPlaceholderText('البحث عن طالب...')).toBeInTheDocument()
    expect(screen.getAllByText('إضافة طالب').length).toBeGreaterThanOrEqual(1)
  })

  it('threads the teacher join code into the entry card', () => {
    render(<StudentList {...props} joinCode="ABCDEFGH" />)
    expect(screen.getByTestId('share-entry-code').textContent).toBe('ABCD-EFGH')
  })

  it('hides the pay.alhalaqa.com share card until there is at least one student', () => {
    render(<StudentList {...props} students={[]} payments={[]} />)
    expect(screen.queryByTestId('share-entry-card')).not.toBeInTheDocument()
  })

  it('filters rows by search', () => {
    render(<StudentList {...props} />)
    fireEvent.change(screen.getByPlaceholderText('البحث عن طالب...'), { target: { value: 'محمد' } })
    expect(screen.queryByText('أحمد علي')).not.toBeInTheDocument()
    expect(screen.getByText('محمد حسن')).toBeInTheDocument()
  })

  it('does not show a per-student invite CTA on unclaimed roster cards', () => {
    const rows: DashboardStudent[] = [
      { id: 's1', full_name: 'أحمد علي', monthly_price: 100, payment_day: 5, claimed_by: null, paymentState: 'unpaid' },
      { id: 's2', full_name: 'محمد حسن', monthly_price: 200, payment_day: 10, claimed_by: 'payer-9', paymentState: 'paid' },
    ]
    const paidS2 = [{ student_id: 's2', paid: true, amount_paid: 200 }]
    render(<StudentList {...props} students={rows} payments={paidS2} />)
    expect(screen.queryByText('دعوة ولي الأمر')).not.toBeInTheDocument()
  })

  it('marks a pending-verification row amber and routes it to the queue, not the profile', () => {
    const rows: DashboardStudent[] = [
      { id: 's1', full_name: 'أحمد علي', monthly_price: 100, payment_day: 5, paymentState: 'pending' },
    ]
    const { container } = render(<StudentList {...props} students={rows} payments={[]} />)
    expect(screen.getAllByText('قيد المراجعة').length).toBeGreaterThanOrEqual(1)
    expect(container.querySelector('a[href="/dashboard/unpaid?student=s1"]')).toBeInTheDocument()
    expect(container.querySelector('a[href="/dashboard/students/s1"]')).toBeNull()
  })

  it('flags unclaimed phone-less rows with the missing-number badge', () => {
    const rows: DashboardStudent[] = [
      { id: 's1', full_name: 'أحمد علي', monthly_price: 100, payment_day: 5, claimed_by: null, phone: null, paymentState: 'unpaid' },
      { id: 's2', full_name: 'محمد حسن', monthly_price: 200, payment_day: 10, claimed_by: null, phone: '+201012345678', paymentState: 'unpaid' },
      { id: 's3', full_name: 'خالد', monthly_price: 50, payment_day: 1, claimed_by: 'payer-9', phone: null, paymentState: 'unpaid' },
    ]
    render(<StudentList {...props} students={rows} payments={[]} />)
    expect(screen.getByTestId('missing-phone-s1')).toBeInTheDocument()
    expect(screen.queryByTestId('missing-phone-s2')).not.toBeInTheDocument()
    expect(screen.queryByTestId('missing-phone-s3')).not.toBeInTheDocument()
  })

  it('puts awaiting-start students in a collapsed section, not the main list', () => {
    const rows: DashboardStudent[] = [
      { id: 's1', full_name: 'أحمد علي', monthly_price: 100, payment_day: 5, paymentState: 'awaiting_start', starts_on: '2026-11-01' },
      { id: 's2', full_name: 'محمد حسن', monthly_price: 200, payment_day: 10, paymentState: 'unpaid' },
    ]
    render(<StudentList {...props} students={rows} payments={[]} />)
    expect(screen.getByTestId('awaiting-start-toggle')).toBeInTheDocument()
    expect(screen.queryByText('أحمد علي')).not.toBeInTheDocument()
    expect(screen.getByText('محمد حسن')).toBeInTheDocument()
    fireEvent.click(screen.getByTestId('awaiting-start-toggle'))
    expect(screen.getByText('أحمد علي')).toBeInTheDocument()
    expect(screen.getByText('محمد حسن')).toBeInTheDocument()
  })

  it('keeps a pending receipt actionable even when the cycle is not due', () => {
    const rows: DashboardStudent[] = [{ id: 's1', full_name: 'أحمد علي', monthly_price: 100, payment_day: 5, paymentState: 'pending' }]
    const { container } = render(<StudentList {...props} students={rows} payments={[]} />)
    expect(screen.getByText('قيد المراجعة')).toBeInTheDocument()
    expect(container.querySelector('a[href="/dashboard/unpaid?student=s1"]')).toBeInTheDocument()
  })

  it('opens the exact receipt for a pending row instead of blind-settling it', () => {
    const rows: DashboardStudent[] = [
      { id: 's1', full_name: 'أحمد علي', monthly_price: 100, payment_day: 5, paymentState: 'pending', pendingProofId: 'p1' },
    ]
    render(<StudentList {...props} students={rows} payments={[]} />)
    const cta = screen.getByText('مراجعة الإيصال').closest('a')
    expect(cta).toHaveAttribute('href', '/dashboard/unpaid?student=s1&receipt=p1')
    expect(screen.queryByText('تحديد كمدفوع')).not.toBeInTheDocument()
  })

  it('falls back to the student-scoped queue when the proof id is unknown', () => {
    const rows: DashboardStudent[] = [
      { id: 's1', full_name: 'أحمد علي', monthly_price: 100, payment_day: 5, paymentState: 'pending', pendingProofId: null },
    ]
    render(<StudentList {...props} students={rows} payments={[]} />)
    const cta = screen.getByText('مراجعة الإيصال').closest('a')
    expect(cta).toHaveAttribute('href', '/dashboard/unpaid?student=s1')
  })

  it('each row links to profile', () => {
    const { container } = render(<StudentList {...props} />)
    const link = container.querySelector('a[href="/dashboard/students/s1"]')
    expect(link).toBeInTheDocument()
  })

  it('overlays only the overdue students when showOverdue (?overdue=1 email CTA)', () => {
    const rows: DashboardStudent[] = [
      { id: 's1', full_name: 'أحمد علي', monthly_price: 100, payment_day: 5, next_due_date: '2026-10-01', paymentState: 'unpaid' },
      { id: 's2', full_name: 'محمد حسن', monthly_price: 200, payment_day: 10, next_due_date: '2026-10-01', paymentState: 'unpaid' },
    ]
    render(<StudentList {...props} students={rows} payments={[]} overdueIds={['s2']} showOverdue />)
    expect(screen.getByTestId('overdue-overlay')).toBeInTheDocument()
    expect(screen.getByTestId('overdue-row-s2')).toBeInTheDocument()
    expect(screen.queryByTestId('overdue-row-s1')).not.toBeInTheDocument()
  })

  it('row shows price + next-due readouts and shared green/red status', () => {
    const rows: DashboardStudent[] = [
      { id: 's1', full_name: 'أحمد علي', monthly_price: 100, payment_day: 5, next_due_date: '2026-10-01', paymentState: 'paid' },
      { id: 's2', full_name: 'محمد حسن', monthly_price: 200, payment_day: 10, next_due_date: '2026-10-01', paymentState: 'unpaid' },
    ]
    const { container } = render(<StudentList {...props} students={rows} />)
    expect(screen.getAllByText('100 ج.م').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText(/الاستحقاق/).length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('مدفوع').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('لم يدفع').length).toBeGreaterThanOrEqual(1)
    expect(container.querySelector('[class*="bg-emerald-50"]')).toBeInTheDocument()
    expect(container.querySelector('[class*="bg-red-50"]')).toBeInTheDocument()
  })

  it('inline toggle has 44px target', () => {
    render(<StudentList {...props} />)
    const btn = screen.getByText('تحديد كمدفوع')
    expect(btn.className).toContain('min-h-[44px]')
  })

  it('undo button opens confirm dialog instead of navigating', () => {
    render(<StudentList {...props} />)
    fireEvent.click(screen.getByTestId('undo-s1'))
    expect(screen.getByText('تراجع عن الدفع')).toBeInTheDocument()
    expect(screen.getByText('نعم، تراجع')).toBeInTheDocument()
  })

  it('confirming undo closes the dialog (no haunting later toggles)', async () => {
    render(<StudentList {...props} />)
    fireEvent.click(screen.getByTestId('undo-s1'))
    expect(screen.getByText('تراجع عن الدفع')).toBeInTheDocument()
    fireEvent.click(screen.getByText('نعم، تراجع'))
    expect(await screen.findByText('تحديد كمدفوع')).toBeInTheDocument()
    expect(screen.queryByText('تراجع عن الدفع')).not.toBeInTheDocument()
  })

  it('month view: weekly student shows the per-cycle tally and partial badge', () => {
    const rows: DashboardStudent[] = [
      {
        id: 'w1',
        full_name: 'محمد حسن',
        monthly_price: 100,
        payment_day: 1,
        frequency: 'weekly',
        paymentState: 'unpaid',
        currentMonthKey: '2027-01-16',
        monthView: {
          status: 'partial',
          dueCount: 4,
          paidCount: 2,
          pendingCount: 0,
          canSettle: true,
          canUndo: false,
          pendingProofId: null,
          focusDueISO: '2027-01-16',
        },
      },
    ]
    render(<StudentList {...props} month="2027-01-01" students={rows} payments={[]} isCurrentMonth />)
    expect(screen.getAllByText('مدفوع جزئياً').length).toBeGreaterThanOrEqual(1)
    expect(screen.getByTestId('cycle-tally-w1')).toHaveTextContent('مدفوع 2 من 4')
    expect(screen.getByText('تحديد كمدفوع')).toBeInTheDocument()
  })

  it('month view: past month is read-only when the outstanding cycle is not in it', () => {
    const rows: DashboardStudent[] = [
      {
        id: 's2',
        full_name: 'محمد حسن',
        monthly_price: 200,
        payment_day: 1,
        paymentState: 'unpaid',
        claimed_by: 'payer-9',
        currentMonthKey: '2026-12-01',
        monthView: {
          status: 'unpaid',
          dueCount: 1,
          paidCount: 0,
          pendingCount: 0,
          canSettle: false,
          canUndo: false,
          pendingProofId: null,
          focusDueISO: '2027-01-01',
        },
      },
    ]
    render(<StudentList {...props} month="2027-01-01" students={rows} payments={[]} isCurrentMonth={false} />)
    expect(screen.getByText('لم يدفع')).toBeInTheDocument()
    expect(screen.queryByText('تحديد كمدفوع')).not.toBeInTheDocument()
    expect(screen.queryByTestId('undo-s2')).not.toBeInTheDocument()
    expect(screen.queryByText('تذكير')).not.toBeInTheDocument()
  })

  it('month view: current-month multi-month debtor keeps the settle button and settles the oldest unpaid cycle', async () => {
    const rows: DashboardStudent[] = [
      {
        id: 's2',
        full_name: 'محمد حسن',
        monthly_price: 200,
        payment_day: 1,
        paymentState: 'unpaid',
        claimed_by: 'payer-9',
        currentMonthKey: '2026-12-01',
        monthView: {
          status: 'unpaid',
          dueCount: 1,
          paidCount: 0,
          pendingCount: 0,
          canSettle: true,
          canUndo: false,
          pendingProofId: null,
          focusDueISO: '2027-01-01',
        },
      },
    ]
    render(<StudentList {...props} month="2027-01-01" students={rows} payments={[]} isCurrentMonth />)
    const settle = screen.getByText('تحديد كمدفوع')
    fireEvent.click(settle)
    await waitFor(() => {
      expect(toggleStudentPayment).toHaveBeenCalledWith('s2', '2026-12-01')
    })
  })

  it('month view: outstanding pending receipt routes to the receipt queue', () => {
    const rows: DashboardStudent[] = [
      {
        id: 's1',
        full_name: 'أحمد علي',
        monthly_price: 100,
        payment_day: 1,
        paymentState: 'pending',
        pendingProofId: 'p1',
        currentMonthKey: '2027-01-01',
        monthView: {
          status: 'pending',
          dueCount: 1,
          paidCount: 0,
          pendingCount: 1,
          canSettle: false,
          canUndo: false,
          pendingProofId: 'p1',
          focusDueISO: '2027-01-01',
        },
      },
    ]
    const { container } = render(
      <StudentList {...props} month="2027-01-01" students={rows} payments={[]} isCurrentMonth />,
    )
    const cta = screen.getByText('مراجعة الإيصال').closest('a')
    expect(cta).toHaveAttribute('href', '/dashboard/unpaid?student=s1&receipt=p1')
    expect(container.querySelector('a[href="/dashboard/students/s1"]')).toBeNull()
    expect(screen.queryByText('تحديد كمدفوع')).not.toBeInTheDocument()
  })

  it('month view: paid current-month row keeps the undo control', () => {
    const rows: DashboardStudent[] = [
      {
        id: 's1',
        full_name: 'أحمد علي',
        monthly_price: 100,
        payment_day: 1,
        paymentState: 'paid',
        currentMonthKey: '2027-02-01',
        paidCycleKey: '2027-01-01',
        monthView: {
          status: 'paid',
          dueCount: 1,
          paidCount: 1,
          pendingCount: 0,
          canSettle: false,
          canUndo: true,
          pendingProofId: null,
          focusDueISO: '2027-01-01',
        },
      },
    ]
    render(<StudentList {...props} month="2027-01-01" students={rows} payments={[]} isCurrentMonth />)
    expect(screen.getByTestId('undo-s1')).toBeInTheDocument()
    expect(screen.queryByText('تحديد كمدفوع')).not.toBeInTheDocument()
  })

  it('checks pasted phones against the full roster, not just the filtered rows on screen', () => {
    const visible: DashboardStudent[] = [
      {
        id: 's1',
        full_name: 'أحمد علي',
        name: 'أحمد علي',
        monthly_price: 100,
        payment_day: 1,
        paymentState: 'unpaid',
        currentMonthKey: '2027-01-01',
        monthView: {
          status: 'unpaid',
          dueCount: 1,
          paidCount: 0,
          pendingCount: 0,
          canSettle: true,
          canUndo: false,
          pendingProofId: null,
          focusDueISO: '2027-01-01',
        },
      },
    ]
    const fullRoster = [
      { id: 's1', name: 'أحمد علي', phone: '+201000000001' },
      { id: 'hidden', name: 'محمود', phone: '+201055555555' },
    ]
    render(
      <StudentList
        {...props}
        month="2027-01-01"
        students={visible}
        existingStudents={fullRoster}
        payments={[]}
        isCurrentMonth
      />,
    )
    fireEvent.click(screen.getAllByText('إضافة طالب')[0])
    fireEvent.click(screen.getByTestId('paste-open'))
    fireEvent.change(screen.getByTestId('paste-textarea'), {
      target: { value: 'محمود 01055555555' },
    })
    expect(screen.getByTestId('paste-bad-row')).toHaveTextContent('الرقم مكرر')
    expect(screen.getByTestId('save-paste')).toBeDisabled()
  })

  it('undo is a compact inline icon, never full-width red', () => {
    render(<StudentList {...props} />)
    const btn = screen.getByTestId('undo-s1')
    expect(btn.className).not.toContain('bg-destructive')
    expect(btn.className).not.toContain('w-full')
  })
})
