import { describe, it, expect, vi, beforeEach } from 'vitest'
import { claimTryDemo } from '@/lib/try-claim'
import { initialDemoState, type DemoState } from '@/lib/try/demo-state'

const mockSupabase = { auth: { getUser: vi.fn() } }

const ctx: {
  teacher: Record<string, unknown> | null
  createdTeacher: Record<string, unknown> | null
  existingStudents: { name: string | null; phone: string | null }[]
  teacherUpdates: Record<string, unknown>[]
  insertedStudents: Record<string, unknown>[]
  deletedStudents: string[]
  rpcCalls: Array<[string, Record<string, unknown>]>
  rpcError: { message: string } | null
} = {
  teacher: null,
  createdTeacher: null,
  existingStudents: [],
  teacherUpdates: [],
  insertedStudents: [],
  deletedStudents: [],
  rpcCalls: [],
  rpcError: null,
}

function makeChain(table: string): Record<string, any> {
  const b: Record<string, any> = {}
  const chain = () => b
  b.select = vi.fn(chain)
  b.eq = vi.fn(chain)
  b.is = vi.fn(() => Promise.resolve({ data: ctx.existingStudents, error: null }))
  b.update = vi.fn((row: unknown) => {
    ctx.teacherUpdates.push(row as Record<string, unknown>)
    return b
  })
  b.insert = vi.fn((row: unknown) => {
    if (table === 'students') ctx.insertedStudents.push(row as Record<string, unknown>)
    if (table === 'teachers') {
      return {
        select: () => ({
          single: () => Promise.resolve({ data: ctx.createdTeacher, error: null }),
        }),
      }
    }
    return Promise.resolve({ error: null })
  })
  b.delete = vi.fn(() => ({
    eq: (_col: string, id: string) => {
      ctx.deletedStudents.push(id)
      return Promise.resolve({ error: null })
    },
  }))
  b.maybeSingle = vi.fn(() =>
    Promise.resolve({ data: table === 'teachers' ? ctx.teacher : null, error: null }),
  )
  return b
}

const mockService = {
  from: vi.fn((table: string) => makeChain(table)),
  rpc: vi.fn((name: string, args: Record<string, unknown>) => {
    ctx.rpcCalls.push([name, args])
    return Promise.resolve({ error: ctx.rpcError })
  }),
}

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(() => mockSupabase),
}))
vi.mock('@/lib/supabase/service', () => ({
  createServiceClient: vi.fn(() => mockService),
}))
vi.mock('@/lib/log-activity', () => ({
  logActivity: vi.fn().mockResolvedValue(undefined),
}))

function payload(overrides: Partial<DemoState> = {}): DemoState {
  return {
    ...initialDemoState(),
    priceInput: '250',
    students: [
      {
        id: 's1',
        name: 'أحمد',
        phone: '+201012345678',
        monthly_price: 250,
        frequency: 'monthly',
        starts_on: '2027-01-01',
        next_due_date: '2027-01-01',
      },
      {
        id: 's2',
        name: 'سارة',
        phone: '+966551234567',
        monthly_price: 250,
        frequency: 'monthly',
        starts_on: '2027-01-01',
        next_due_date: '2027-01-01',
      },
    ],
    payments: [{ studentId: 's1', month: '2027-01-01', paid: true }],
    ...overrides,
  }
}

beforeEach(() => {
  vi.clearAllMocks()
  ctx.teacher = { id: 'teacher-1', default_monthly_price: 0 }
  ctx.createdTeacher = { id: 'teacher-1', default_monthly_price: 0 }
  ctx.existingStudents = []
  ctx.teacherUpdates = []
  ctx.insertedStudents = []
  ctx.deletedStudents = []
  ctx.rpcCalls = []
  ctx.rpcError = null
  mockSupabase.auth.getUser.mockResolvedValue({ data: { user: { id: 'user-1' } } })
})

describe('claimTryDemo', () => {
  it('rejects without a session', async () => {
    mockSupabase.auth.getUser.mockResolvedValue({ data: { user: null } })
    const res = await claimTryDemo(payload())
    expect(res).toEqual({ error: 'Unauthorized' })
  })

  it('rejects invalid demo payloads without writing', async () => {
    const res = await claimTryDemo(payload({ priceInput: '0' }))
    expect((res as { error?: string }).error).toBeTruthy()
    expect(ctx.insertedStudents).toHaveLength(0)
    expect(ctx.teacherUpdates).toHaveLength(0)
  })

  it('rejects unsupported phone numbers', async () => {
    const res = await claimTryDemo(
      payload({
        students: [
          {
            id: 's1',
            name: 'أحمد',
            phone: '+971501234567',
            monthly_price: 250,
            frequency: 'monthly',
            starts_on: '2027-01-01',
            next_due_date: '2027-01-01',
          },
        ],
        payments: [],
      }),
    )
    expect((res as { error?: string }).error).toBeTruthy()
    expect(ctx.insertedStudents).toHaveLength(0)
  })

  it('new account: applies demo settings, imports students and settles paid cycles', async () => {
    const res = await claimTryDemo(payload())
    expect(res).toMatchObject({
      success: true,
      imported: 2,
      skipped: 0,
      paymentsImported: 1,
      appliedSettings: true,
    })
    expect(ctx.teacherUpdates[0]).toMatchObject({
      default_monthly_price: 250,
      default_frequency: 'monthly',
      default_weekday: null,
    })
    expect(ctx.insertedStudents).toHaveLength(2)
    expect(ctx.insertedStudents.map((s) => s.phone)).toEqual([
      '+201012345678',
      '+966551234567',
    ])
    expect(ctx.rpcCalls).toHaveLength(1)
    expect(ctx.rpcCalls[0][0]).toBe('settle_cycle')
    expect(ctx.rpcCalls[0][1]).toMatchObject({
      p_cycle_key: '2027-01-01',
      p_amount: 250,
      p_next_due: '2027-02-01',
    })
  })

  it('strips a glued phone out of an older saved demo name and keeps it as the phone', async () => {
    const res = await claimTryDemo(
      payload({
        students: [
          {
            id: 's1',
            name: 'أحمد محمد ٠١٠١٢٣٤٥٦٧٨',
            phone: null,
            monthly_price: 250,
            frequency: 'monthly',
            starts_on: '2027-01-01',
            next_due_date: '2027-01-01',
          },
        ],
        payments: [],
      }),
    )
    expect(res).toMatchObject({ success: true, imported: 1 })
    expect(ctx.insertedStudents[0]).toMatchObject({
      name: 'أحمد محمد',
      phone: '+201012345678',
    })
  })

  it('existing account: append-only, skips duplicates, keeps existing settings', async () => {
    ctx.teacher = { id: 'teacher-1', default_monthly_price: 150 }
    ctx.existingStudents = [{ name: 'أحمد', phone: '+201012345678' }]
    const res = await claimTryDemo(payload())
    expect(res).toMatchObject({ success: true, imported: 1, skipped: 1, appliedSettings: false })
    expect(ctx.teacherUpdates).toHaveLength(0)
    expect(ctx.insertedStudents).toHaveLength(1)
    expect(ctx.insertedStudents[0].phone).toBe('+966551234567')
  })

  it('rolls back the inserted student when a payment fails to settle', async () => {
    ctx.rpcError = { message: 'boom' }
    const res = await claimTryDemo(payload())
    expect((res as { error?: string }).error).toBeTruthy()
    expect(ctx.deletedStudents).toHaveLength(1)
    expect(ctx.insertedStudents).toHaveLength(1)
  })
})
