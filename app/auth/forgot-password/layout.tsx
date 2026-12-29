import type { ReactNode } from 'react'
import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/seo'

export const metadata: Metadata = pageMetadata({
  title: 'استعادة كلمة المرور | الحلقة',
  description:
    'أدخل بريدك الإلكتروني لإرسال رابط استعادة كلمة المرور لحسابك في منصة الحلقة.',
  path: '/auth/forgot-password',
  index: false,
})

export default function ForgotPasswordLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return children
}
