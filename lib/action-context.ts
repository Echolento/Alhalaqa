import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { getRequestUser } from '@/lib/supabase/request-user'

type Supabase = Awaited<ReturnType<typeof createClient>>
type Service = ReturnType<typeof createServiceClient>

export type ActionContext =
  | { user: { id: string }; supabase: Supabase; service: Service }
  | { error: 'Unauthorized' }

export async function requireUser(): Promise<ActionContext> {
  const [user, supabase] = await Promise.all([getRequestUser(), createClient()])
  if (!user) return { error: 'Unauthorized' }
  return { user, supabase, service: createServiceClient() }
}
