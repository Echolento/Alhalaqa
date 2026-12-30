import type { Metadata } from 'next'
import { InstallPageCard } from '@/components/pwa/install-page-card'
import { pageMetadata } from '@/lib/seo'

export const metadata: Metadata = pageMetadata({
  title: 'تثبيت الحلقة من Chrome | الحلقة',
  description:
    'خطوات تثبيت تطبيق الحلقة من متصفح Chrome لاستيراد جهات الاتصال وتلقّي تذكيرات الدفع حتى والمتصفح مغلق.',
  path: '/install',
  index: false,
})

/**
 * Landing page for the one-time move onto a Chrome-installed icon.
 * Public on purpose: it is opened from inside another browser, before the
 * teacher has any session there.
 */
export default function InstallPage() {
  return <InstallPageCard />
}
