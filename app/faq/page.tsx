import Link from 'next/link'
import { JsonLd } from '@/components/seo/json-ld'
import { ClosingCta, FaqList, PageHero } from '@/components/marketing/page-parts'
import { MarketingShell } from '@/components/marketing/marketing-shell'
import { FAQ_ITEMS } from '@/lib/faq'
import { FAQ_DESCRIPTION, FAQ_TITLE, pageMetadata } from '@/lib/seo'
import {
  breadcrumbSchema,
  faqPageSchema,
  schemaGraph,
  webPageSchema,
} from '@/lib/structured-data'

export const metadata = pageMetadata({
  title: FAQ_TITLE,
  description: FAQ_DESCRIPTION,
  path: '/faq',
})

const CRUMBS = [
  { name: 'الرئيسية', path: '/' },
  { name: 'الأسئلة الشائعة', path: '/faq' },
]

export default function FaqPage() {
  return (
    <MarketingShell>
      <JsonLd
        data={schemaGraph([
          webPageSchema({
            path: '/faq',
            name: FAQ_TITLE,
            description: FAQ_DESCRIPTION,
          }),
          breadcrumbSchema(CRUMBS),
          faqPageSchema(FAQ_ITEMS),
        ])}
      />

      <PageHero
        title="الأسئلة الشائعة"
        lead="إجابات مباشرة عن أكثر ما يسأل عنه معلمو القرآن قبل تجربة الحلقة. إذا لم تجد سؤالك، تواصل معنا من صفحة التواصل."
        crumbs={[
          { name: 'الرئيسية', href: '/' },
          { name: 'الأسئلة الشائعة', href: '/faq' },
        ]}
      />

      <section className="container mx-auto max-w-5xl px-6 py-10 md:py-12">
        <FaqList items={FAQ_ITEMS} />
        <p className="mt-8 text-sm text-muted-foreground">
          لديك سؤال آخر؟{' '}
          <Link href="/contact" className="rounded-sm text-primary hover:underline">
            تواصل معنا
          </Link>
          .
        </p>
      </section>

      <ClosingCta
        title="جرّب الحلقة قبل أن تقرر"
        line="ابدأ بتجربة بدون تسجيل، وأضف طلابك وشاهد حالة الدفع مباشرة."
      />
    </MarketingShell>
  )
}
