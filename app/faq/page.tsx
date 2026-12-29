import Link from 'next/link'
import { JsonLd } from '@/components/seo/json-ld'
import { ClosingCta, FaqAccordion, PageHero } from '@/components/marketing/page-parts'
import { MarketingShell } from '@/components/marketing/marketing-shell'
import { FAQ_ITEMS, faqGroups } from '@/lib/faq'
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
  const groups = faqGroups()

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
        <div className="space-y-10 md:space-y-12">
          {groups.map((group) => (
            <section key={group.id} aria-labelledby={`faq-${group.id}-title`}>
              <h2
                id={`faq-${group.id}-title`}
                className="text-2xl font-bold text-foreground text-balance"
              >
                {group.title}
              </h2>
              <div className="mt-4">
                <FaqAccordion items={group.items} />
              </div>
            </section>
          ))}
        </div>
        <p className="mt-8 max-w-[65ch] text-sm text-muted-foreground">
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
