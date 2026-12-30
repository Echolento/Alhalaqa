import type { Metadata } from 'next'
import type { ReactNode } from 'react'

export const metadata: Metadata = {
  title: { absolute: 'إعداد الحلقة | الحلقة' },
  robots: { index: false, follow: true },
}

/** Onboarding routes stay out of search results; robots.txt also disallows them. */
export default function WelcomeLayout({ children }: { children: ReactNode }) {
  return children
}
