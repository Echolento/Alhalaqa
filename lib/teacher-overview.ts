// lib/teacher-overview.ts
// Server-side roster loader shared by the dashboard home and the students
// list. One read for the teacher, one roster read (full history + pending
// receipts), one "today" instant so every surface agrees.

import { createClient } from '@/lib/supabase/server'
import { getRequestUser } from '@/lib/supabase/request-user'
import { loadRosterBilling, type RosterBilling } from '@/lib/roster-billing'
import { isValidMonthKey } from '@/lib/billing-period'
import { cairoMonthKey } from '@/lib/month-billing'

export interface TeacherRosterContext {
  roster: RosterBilling
  defaultPrice: number
  teacherId: string | null
  profileId: string
}

export async function loadTeacherRoster(today: Date = new Date()): Promise<TeacherRosterContext | null> {
  const [supabase, user] = await Promise.all([createClient(), getRequestUser()])
  if (!user) return null

  const { data: teacher } = await supabase
    .from('teachers')
    .select('id, default_monthly_price')
    .eq('profile_id', user.id)
    .maybeSingle()

  if (!teacher) {
    return {
      roster: { entries: [], payments: [], proofs: [] },
      defaultPrice: 0,
      teacherId: null,
      profileId: user.id,
    }
  }

  const row = teacher as { id: string; default_monthly_price?: number | null }
  const roster = await loadRosterBilling(supabase, row.id, today)
  return {
    roster,
    defaultPrice: Number(row.default_monthly_price) || 0,
    teacherId: row.id,
    profileId: user.id,
  }
}

/**
 * Canonical YYYY-MM-01 for the dashboard/students month switcher. Invalid
 * values fall back to the current Cairo month; future months clamp to it too
 * (the forward arrow stops at the current month).
 */
export function resolveMonthParam(month: string | undefined, today: Date): string {
  const current = cairoMonthKey(today)
  if (!isValidMonthKey(month)) return current
  return month > current ? current : month
}
