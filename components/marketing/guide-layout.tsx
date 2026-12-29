import type { ReactNode } from 'react'
import Link from 'next/link'
import { JsonLd } from '@/components/seo/json-ld'
import { ClosingCta, PageHero } from '@/components/marketing/page-parts'
import { MarketingShell } from './marketing-shell'
import { GUIDES, guideBySlug, guidePath } from '@/lib/guides'
import {
  articleSchema,
  breadcrumbSchema,
  schemaGraph,
  webPageSchema,
} from '@/lib/structured-data'

const arabicDate = new Intl.DateTimeFormat('ar-EG', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

/** Shared frame for guide articles: schema, hero, body, related links, CTA. */
export function GuideArticle({
  slug,
  children,
}: {
  slug: string
  children: ReactNode
}) {
  const guide = guideBySlug(slug)
  const path = guidePath(slug)
  const crumbs = [
    { name: 'الرئيسية', path: '/' },
    { name: 'دليل المعلم', path: '/guides' },
    { name: guide.heading, path },
  ]
  const related = GUIDES.filter((item) => item.slug !== slug)

  return (
    <MarketingShell>
      <JsonLd
        data={schemaGraph([
          webPageSchema({
            path,
            name: guide.heading,
            description: guide.description,
          }),
          breadcrumbSchema(crumbs),
          articleSchema({
            slug,
            headline: guide.heading,
            description: guide.description,
            publishedAt: guide.publishedAt,
            updatedAt: guide.updatedAt,
          }),
        ])}
      />

      <PageHero
        title={guide.heading}
        lead={guide.lead}
        crumbs={[
          { name: 'الرئيسية', href: '/' },
          { name: 'دليل المعلم', href: '/guides' },
          { name: guide.heading, href: path },
        ]}
      />

      <article className="container mx-auto max-w-3xl px-6 py-10 md:py-14">
        <p className="mb-8 text-xs text-muted-foreground">
          آخر تحديث: {arabicDate.format(new Date(guide.updatedAt))}
        </p>
        <div className="space-y-10 md:space-y-12">{children}</div>

        <footer className="mt-12 max-w-[65ch] space-y-3 border-t border-border pt-6 [&_p]:max-w-[65ch] [&_ul]:max-w-[65ch]">
          <p className="text-sm font-bold">اقرأ أيضاً من دليل المعلم</p>
          <ul className="space-y-2 text-sm">
            {related.map((item) => (
              <li key={item.slug}>
                <Link
                  href={guidePath(item.slug)}
                  className="rounded-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                >
                  {item.heading}
                </Link>
              </li>
            ))}
          </ul>
          <p className="pt-1 text-sm text-muted-foreground">
            هل لديك سؤال لم تجد إجابته؟{' '}
            <Link href="/faq" className="rounded-sm text-primary hover:underline">
              الأسئلة الشائعة
            </Link>{' '}
            أو{' '}
            <Link href="/contact" className="rounded-sm text-primary hover:underline">
              تواصل معنا
            </Link>
            .
          </p>
        </footer>
      </article>

      <ClosingCta
        title="طبّق الخطوات داخل الحلقة"
        line="جرّب الحلقة بحلقتك بدون تسجيل، وأضف طلابك وشاهد حالة الدفع مباشرة."
      />
    </MarketingShell>
  )
}

export function GuideSection({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <section className="space-y-4">
      <h2 className="text-xl md:text-2xl font-bold leading-snug text-balance">{title}</h2>
      {children}
    </section>
  )
}

export function GuideText({ children }: { children: ReactNode }) {
  return <p className="max-w-[65ch] text-muted-foreground leading-8 text-pretty">{children}</p>
}

export function GuidePoints({ items }: { items: ReactNode[] }) {
  return (
    <ul className="max-w-[65ch] space-y-2.5">
      {items.map((item, index) => (
        <li key={index} className="flex gap-3 text-muted-foreground leading-8">
          <span aria-hidden className="mt-3.5 h-1 w-1 shrink-0 rounded-full bg-muted-foreground" />
          <span className="text-pretty">{item}</span>
        </li>
      ))}
    </ul>
  )
}

export function GuideSteps({ items }: { items: ReactNode[] }) {
  return (
    <ol className="max-w-[65ch] list-decimal space-y-3 pr-5 text-muted-foreground leading-8 marker:font-bold marker:text-foreground">
      {items.map((item, index) => (
        <li key={index} className="pr-1 text-pretty">
          {item}
        </li>
      ))}
    </ol>
  )
}

/** Clearly labelled example message; placeholders stay inside brackets. */
export function GuideTemplate({
  label,
  text,
}: {
  label: string
  text: string
}) {
  return (
    <figure className="max-w-[65ch] space-y-2 rounded-lg border border-border bg-card p-5">
      <figcaption className="text-xs font-bold text-muted-foreground">{label}</figcaption>
      <blockquote className="leading-8 text-foreground">
        <span aria-hidden>«</span>
        {text}
        <span aria-hidden>»</span>
      </blockquote>
    </figure>
  )
}
