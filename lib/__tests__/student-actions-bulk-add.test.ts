import { describe, it, expect, vi, beforeEach } from 'vitest'
import { addMultipleStudents } from '@/lib/student-actions'

const state: {
  existing: { name: string | null; phone: string | null }[]
  inserted: Record<string, unknown>[]
  existingError: { message: string } | null
} = {
  existing: [],
  inserted: [],
  existingError: null,
}

const mockService = {
  from: vi.fn((table: string) => {
    if (table === 'teachers') {
      return {
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({
              data: { id: 't1', default_monthly_price: 250, default_frequency: 'monthly', default_weekday: null },
              error: null,
            }),
          }),
        }),
      }
    }
    if (table === 'students') {
      return {
        select: () => ({
          eq: () => ({
            is: async () => ({ data: state.existing, error: state.existingError }),
          }),
        }),
        insert: async (rows: Record<string, unknown>[]) => {
          state.inserted = rows
          return { error: null }
        },
      }
    }
    throw new Error('unexpected table ' + table)
  }),
}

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
  state.existing = []
  state.inserted = []
  state.existingError = null
})

describe('addMultipleStudents server-side guard', () => {
  it('cleans names, formats phones, and applies teacher defaults', async () => {
    const res = await addMultipleStudents([
      { name: '  أحمد   محمد ', phone: '01012345678' },
      { name: 'سارة علي' },
    ])
    expect(res).toEqual({ success: true })
    expect(state.inserted).toHaveLength(2)
    expect(state.inserted[0]).toMatchObject({
      teacher_id: 't1',
      name: 'أحمد محمد',
      phone: '+201012345678',
      monthly_price: 250,
      frequency: 'monthly',
    })
    expect(state.inserted[1]).toMatchObject({
      teacher_id: 't1',
      name: 'سارة علي',
      phone: null,
    })
  })

  it('rejects invalid phones instead of storing them', async () => {
    const res = await addMultipleStudents([{ name: 'أحمد', phone: '12345678' }])
    expect('error' in res).toBe(true)
    expect(state.inserted).toHaveLength(0)
  })

  it('rejects empty and overlong names', async () => {
    expect('error' in (await addMultipleStudents([{ name: '   ' }]))).toBe(true)
    expect('error' in (await addMultipleStudents([{ name: 'ا'.repeat(121) }]))).toBe(true)
    expect(state.inserted).toHaveLength(0)
  })

  it('rejects duplicate phones within the batch', async () => {
    const res = await addMultipleStudents([
      { name: 'أحمد', phone: '01012345678' },
      { name: 'محمود', phone: '+201012345678' },
    ])
    expect('error' in res).toBe(true)
    expect(state.inserted).toHaveLength(0)
  })

  it('rejects a phone that already exists on the roster', async () => {
    state.existing = [{ name: 'سارة', phone: '+201000000001' }]
    const res = await addMultipleStudents([{ name: 'سارة علي', phone: '01000000001' }])
    expect('error' in res).toBe(true)
    expect(state.inserted).toHaveLength(0)
  })

  it('rejects a phone-less name duplicate but allows a different name with a new phone', async () => {
    state.existing = [{ name: 'عمر خالد', phone: null }]
    const dup = await addMultipleStudents([{ name: '  عمر   خالد ' }])
    expect('error' in dup).toBe(true)

    const dupBatch = await addMultipleStudents([{ name: 'يوسف' }, { name: 'يوسف' }])
    expect('error' in dupBatch).toBe(true)
    expect(state.inserted).toHaveLength(0)

    const ok = await addMultipleStudents([{ name: 'يوسف', phone: '01111111111' }])
    expect(ok).toEqual({ success: true })
    expect(state.inserted).toHaveLength(1)
  })

  it('caps a single bulk insert at 500 students', async () => {
    const tooMany = Array.from({ length: 501 }, (_, i) => ({ name: `طالب ${i + 1}` }))
    const res = await addMultipleStudents(tooMany)
    expect('error' in res).toBe(true)
    expect(state.inserted).toHaveLength(0)
  })
})
