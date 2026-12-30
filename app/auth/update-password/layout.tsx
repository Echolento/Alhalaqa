import type { ReactNode } from 'react'
import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/seo'

export const metadata: Metadata = pageMetadata({
  title: 'كلمة المرور الجديدة | الحلقة',
  description: 'عيّن كلمة مرور قوية لحسابك في الحلقة.',
  path: '/auth/update-password',
  index: false,
})

export default function UpdatePasswordLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return children
}
