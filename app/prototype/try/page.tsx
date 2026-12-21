// PROTOTYPE — throwaway. Branch: prototype/try-flow. Issue #40.
// Question: does the "try Alhalaqa with your own class before signup" flow
// feel right, and does the progress screen prove its value?
// Not production: 404s in production builds unless ALLOW_TRY_PROTOTYPE=1,
// state lives in sessionStorage.

import { notFound } from 'next/navigation'
import { isTryPrototypeEnabled } from '@/lib/prototype/enabled'
import { TryPrototype } from './try-prototype'

export const metadata = {
  title: 'نموذج تجريبي — جرّب الحلقة بحلقتك',
}

export default function PrototypeTryPage() {
  if (!isTryPrototypeEnabled()) notFound()
  return <TryPrototype />
}
