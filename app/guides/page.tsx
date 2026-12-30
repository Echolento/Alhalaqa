import Link from 'next/link'
import { JsonLd } from '@/components/seo/json-ld'
import { ArrowLink, ClosingCta, PageHero } from '@/components/marketing/page-parts'
import { MarketingShell } from '@/components/marketing/marketing-shell'
import { GUIDES, guidePath } from '@/lib/guides'
import { GUIDES_DESCRIPTION, GUIDES_TITLE, pageMetadata } from '@/lib/seo'
import {
  breadcrumbSchema,
  schemaGraph,
  webPageSchema,
} from '@/lib/structured-data'

export const metadata = pageMetadata({
  title: GUIDES_TITLE,
  description: GUIDES_DESCRIPTION,
  path: '/guides',
})

const CRUMBS = [
  { name: 'الرئيسية', path: '/' },
  { name: 'دليل المعلم', path: '/guides' },
]

export default function GuidesPage() {
  return (
    <MarketingShell>
      <JsonLd
        data={schemaGraph([
          webPageSchema({
            path: '/guides',
            name: GUIDES_TITLE,
            description: GUIDES_DESCRIPTION,
          }),
          breadcrumbSchema(CRUMBS),
        ])}
      />

      <PageHero
        title="دليل المعلم"
        lead="أدلة عملية قصيرة تساعدك على تنظيم مستحقات حلقتك، والتواصل مع أولياء الأمور بلطف ووضوح، وإدخال طلابك إلى الحلقة بسرعة."
        crumbs={[
          { name: 'الرئيسية', href: '/' },
          { name: 'دليل المعلم', href: '/guides' },
        ]}
      />

      <section className="container mx-auto max-w-5xl px-6 py-10 md:py-12">
        <div className="border-t border-border">
          {GUIDES.map((guide) => (
            <article key={guide.slug} className="border-b border-border py-7">
              <h2 className="text-xl md:text-2xl font-bold leading-snug text-balance">
                <Link
                  href={guidePath(guide.slug)}
                  className="rounded-sm transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                >
                  {guide.heading}
                </Link>
              </h2>
              <p className="mt-3 max-w-[65ch] text-muted-foreground leading-8 text-pretty">
                {guide.lead}
              </p>
              <div className="mt-4">
                <ArrowLink href={guidePath(guide.slug)}>اقرأ الدليل</ArrowLink>
              </div>
            </article>
          ))}
        </div>
      </section>

      <ClosingCta
        title="لديك سؤال آخر عن الحلقة؟"
        line="قد تجد الإجابة في الأسئلة الشائعة، أو راسلنا مباشرة ونحن سعداء بمساعدتك."
      />
    </MarketingShell>
  )
}
