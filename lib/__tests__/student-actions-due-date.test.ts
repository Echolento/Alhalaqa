import { describe, it, expect, vi, beforeEach } from 'vitest'
import { updateStudentDueDate } from '@/lib/student-actions'
import { assertOwnsStudent } from '@/lib/ownership'
import { logActivity } from '@/lib/log-activity'

const mockAssertOwnsStudent = vi.mocked(assertOwnsStudent)
const mockLogActivity = vi.mocked(logActivity)

const validStudent = {
  id: 's1',
  name: 'أحمد علي',
  next_due_date: '2027-01-01',
  starts_on: '2027-01-01',
}

const state: {
  student: typeof validStudent | null
  hasPaid: boolean
  studentError: { message: string } | null
  paidError: { message: string } | null
  updateError: { message: string } | null
  updates: Record<string, unknown>[]
} = {
  student: validStudent,
  hasPaid: false,
  studentError: null,
  paidError: null,
  updateError: null,
  updates: [],
}

function makeChain(table: string): Record<string, any> {
  const b: Record<string, any> = {}
  const chain = () => b
  b._updated = false
  b.select = vi.fn(chain)
  b.is = vi.fn(chain)
  b.eq = vi.fn(chain)
  b.limit = vi.fn(() =>
    Promise.resolve({
      data: table === 'student_payments' && state.hasPaid ? [{ id: 'p1' }] : [],
      error: table === 'student_payments' ? state.paidError : null,
    }),
  )
  b.update = vi.fn((patch: Record<string, unknown>) => {
    state.updates.push(patch)
    b._updated = true
    return b
  })
  b.maybeSingle = vi.fn(() => {
    if (b._updated) {
      if (state.updateError) return Promise.resolve({ data: null, error: state.updateError })
      const patch = state.updates[state.updates.length - 1] ?? {}
      return Promise.resolve({
        data: { ...(state.student ?? {}), ...patch },
        error: null,
      })
    }
    return Promise.resolve({
      data: table === 'students' ? state.student : null,
      error: table === 'students' ? state.studentError : null,
    })
  })
  return b
}

const mockService = { from: vi.fn((table: string) => makeChain(table)) }

vi.mock('@/lib/action-context', () => ({
  requireUser: vi.fn(async () => ({
    user: { id: 'u1' },
    supabase: {},
    service: mockService,
  })),
}))
vi.mock('@/lib/ownership', () => ({
  assertOwnsStudent: vi.fn(),
  getOwnTeacherId: vi.fn(async () => 't1'),
}))
vi.mock('@/lib/log-activity', () => ({
  logActivity: vi.fn(async () => undefined),
}))

beforeEach(() => {
  vi.clearAllMocks()
  state.student = validStudent
  state.hasPaid = false
  state.studentError = null
  state.paidError = null
  state.updateError = null
  state.updates = []
  mockAssertOwnsStudent.mockResolvedValue('t1')
  mockService.from.mockClear()
})

describe('updateStudentDueDate', () => {
  it('rejects malformed or impossible calendar dates without writing', async () => {
    for (const bad of ['15/02/2027', '2027-02-30', '2027-2-3', '', 'not-a-date']) {
      const res = await updateStudentDueDate('s1', bad)
      expect('error' in res).toBe(true)
    }
    expect(mockAssertOwnsStudent).not.toHaveBeenCalled()
    expect(state.updates).toHaveLength(0)
  })

  it('rejects a student that is not owned by the caller', async () => {
    mockAssertOwnsStudent.mockResolvedValue(null)
    const res = await updateStudentDueDate('s1', '2027-02-15')
    expect(res).toEqual({ error: 'الطالب غير موجود' })
    expect(state.updates).toHaveLength(0)
  })

  it('never-paid student: moves next_due_date and starts_on together', async () => {
    const res = await updateStudentDueDate('s1', '2027-02-15')
    expect(res).toEqual({ success: true })
    expect(state.updates).toEqual([{ next_due_date: '2027-02-15', starts_on: '2027-02-15' }])
    expect(mockLogActivity).toHaveBeenCalledWith(
      expect.objectContaining({
        actionType: 'student_update',
        entityType: 'student',
        entityId: 's1',
        details: expect.objectContaining({
          old_due_date: '2027-01-01',
          new_due_date: '2027-02-15',
        }),
      }),
      'u1',
    )
  })

  it('student with payment history: moves only next_due_date, keeping starts_on intact', async () => {
    state.hasPaid = true
    const res = await updateStudentDueDate('s1', '2027-01-10')
    expect(res).toEqual({ success: true })
    expect(state.updates).toEqual([{ next_due_date: '2027-01-10' }])
    expect(state.updates[0]).not.toHaveProperty('starts_on')
  })

  it('returns the database error when the update fails', async () => {
    state.updateError = { message: 'boom' }
    const res = await updateStudentDueDate('s1', '2027-02-15')
    expect(res).toEqual({ error: 'boom' })
    expect(mockLogActivity).not.toHaveBeenCalled()
  })
})
