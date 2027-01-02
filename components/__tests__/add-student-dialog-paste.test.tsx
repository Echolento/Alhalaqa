import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { AddStudentDialog } from '@/components/dashboard/add-student-dialog'
import { addMultipleStudents } from '@/lib/student-actions'
import { PHONE_UNSUPPORTED_REASON } from '@/lib/try/importing'
import type { StudentView } from '@/lib/types'

vi.mock('@/lib/student-actions', () => ({
  addStudent: vi.fn(() => ({ success: true })),
  addMultipleStudents: vi.fn(() => ({ success: true })),
  getBillingDefaults: vi.fn(() => Promise.resolve(undefined)),
}))

vi.mock('@/lib/contacts', () => ({
  isContactPickerAvailable: () => false,
  pickContacts: vi.fn(),
  findDuplicates: () => [],
  ContactPickerError: class ContactPickerError extends Error {},
}))

const existing: StudentView[] = [
  { id: 's1', name: 'سارة علي', phone: '+201012345678' },
  { id: 's2', name: 'عمر خالد', phone: null },
]

function openPaste() {
  render(<AddStudentDialog students={existing} />)
  fireEvent.click(screen.getByText('إضافة طالب'))
  fireEvent.click(screen.getByTestId('paste-open'))
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('AddStudentDialog — paste a roster', () => {
  it('opens the paste view from the add dialog and shows a live preview', () => {
    openPaste()
    expect(screen.getByText('لصق قائمة الطلاب')).toBeInTheDocument()
    expect(screen.getByTestId('paste-textarea')).toBeInTheDocument()
    // Nothing pasted yet: the primary button has nothing to submit.
    expect(screen.getByTestId('save-paste')).toBeDisabled()
  })

  it('parses mixed paste, flags duplicates/unsupported lines, and submits only clean rows', async () => {
    openPaste()
    fireEvent.change(screen.getByTestId('paste-textarea'), {
      target: {
        value: [
          'أحمد محمد ٠١٠٢٢٢٢٢٢٢٢',
          'سارة علي، 01012345678',
          'منى حسن (01098765432)',
          'خالد 12345678',
          'يوسف حسن',
          '',
        ].join('\n'),
      },
    })

    expect(screen.getByTestId('paste-summary')).toHaveTextContent('هيضاف 3 طالب')
    expect(screen.getByText('أحمد محمد')).toBeInTheDocument()
    expect(screen.getByText('+201022222222')).toBeInTheDocument()
    expect(screen.getByText('+201098765432')).toBeInTheDocument()
    expect(screen.getByText('بدون رقم')).toBeInTheDocument()

    const badRows = screen.getAllByTestId('paste-bad-row')
    expect(badRows).toHaveLength(2)
    expect(badRows[0]).toHaveTextContent('الرقم مكرر')
    expect(badRows[1]).toHaveTextContent(PHONE_UNSUPPORTED_REASON)

    expect(screen.getByTestId('save-paste')).toHaveTextContent('إضافة 3 طالب')
    fireEvent.click(screen.getByTestId('save-paste'))

    await waitFor(() => {
      expect(vi.mocked(addMultipleStudents)).toHaveBeenCalledWith([
        { name: 'أحمد محمد', phone: '+201022222222' },
        { name: 'منى حسن', phone: '+201098765432' },
        { name: 'يوسف حسن', phone: undefined },
      ])
    })
  })

  it('keeps the button disabled when every pasted line is unusable', () => {
    openPaste()
    fireEvent.change(screen.getByTestId('paste-textarea'), {
      target: { value: '01012345678\nخالد 12345678' },
    })

    expect(screen.getByTestId('paste-summary')).toHaveTextContent('مفيش طلاب جاهزين للإضافة')
    expect(screen.getAllByTestId('paste-bad-row')).toHaveLength(2)
    expect(screen.getByTestId('save-paste')).toBeDisabled()
    expect(vi.mocked(addMultipleStudents)).not.toHaveBeenCalled()
  })

  it('flags a name-only duplicate against an existing phone-less student', () => {
    openPaste()
    fireEvent.change(screen.getByTestId('paste-textarea'), {
      target: { value: '  عمر   خالد  ' },
    })

    expect(screen.getByTestId('paste-summary')).toHaveTextContent('مفيش طلاب جاهزين للإضافة')
    expect(screen.getByTestId('paste-bad-row')).toHaveTextContent('الاسم مكرر')
    expect(screen.getByTestId('save-paste')).toBeDisabled()
  })

  it('caps a huge paste at 500 lines and says so instead of silently dropping', () => {
    openPaste()
    const lines = Array.from({ length: 502 }, (_, i) => `طالب ${i + 1}`)
    fireEvent.change(screen.getByTestId('paste-textarea'), {
      target: { value: lines.join('\n') },
    })

    expect(screen.getByTestId('paste-over-cap')).toHaveTextContent('أول 500 سطر')
    expect(screen.getByTestId('paste-summary')).toHaveTextContent('هيضاف 500 طالب')
    expect(screen.getByTestId('save-paste')).toHaveTextContent('إضافة 500 طالب')
  })

  it('returns to the single-add form via رجوع without losing the normal add path', () => {
    openPaste()
    fireEvent.change(screen.getByTestId('paste-textarea'), { target: { value: 'أحمد محمد' } })
    fireEvent.click(screen.getByText('رجوع'))
    expect(screen.getByText('إضافة طالب جديد')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('أدخل اسم الطالب')).toBeInTheDocument()

    fireEvent.click(screen.getByTestId('paste-open'))
    expect(screen.getByTestId('paste-textarea')).toHaveValue('')
  })
})
