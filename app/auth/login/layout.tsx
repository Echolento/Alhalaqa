import type { ReactNode } from 'react'
import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/seo'

export const metadata: Metadata = pageMetadata({
  title: 'تسجيل الدخول | الحلقة',
  description:
    'سجّل الدخول إلى حسابك في الحلقة لمتابعة الطلاب والمستحقات المالية وتحديث حالة المدفوعات.',
  path: '/auth/login',
  index: false,
})

export default function LoginLayout({ children }: Readonly<{ children: ReactNode }>) {
  return children
}
