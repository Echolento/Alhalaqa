import type { ReactNode } from 'react'
import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/seo'

export const metadata: Metadata = pageMetadata({
  title: 'إنشاء حساب معلم | الحلقة',
  description:
    'أنشئ حسابك المجاني في الحلقة لمتابعة طلابك ومستحقاتك المالية، مع رابط دفع لكل ولي أمر وتذكيرات تلقائية.',
  path: '/auth/signup',
  index: false,
})

export default function SignUpLayout({ children }: Readonly<{ children: ReactNode }>) {
  return children
}
