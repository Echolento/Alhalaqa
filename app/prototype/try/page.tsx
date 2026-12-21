// PROTOTYPE — throwaway. Branch: prototype/try-flow. Issue #40.
// Question: does the "try Alhalaqa with your own class before signup" flow
// feel right, and does the progress screen prove its value?
// Not production: 404s in production builds, state lives in sessionStorage.

import { notFound } from 'next/navigation'
import { TryPrototype } from './try-prototype'

export const metadata = {
  title: 'نموذج تجريبي — جرّب الحلقة بحلقتك',
}

export default function PrototypeTryPage() {
  if (process.env.NODE_ENV === 'production') notFound()
  return <TryPrototype />
}
