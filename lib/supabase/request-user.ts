import { cache } from 'react'
import { createClient } from '@/lib/supabase/server'

/**
 * Request-scoped authenticated user. Layouts and pages render in the same
 * request, so without this each one pays a fresh Supabase auth round-trip.
 * React's cache dedupes the call for the lifetime of one server request.
 */
export const getRequestUser = cache(async () => {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  return user ?? null
})
