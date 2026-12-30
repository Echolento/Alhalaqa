import Link from 'next/link'
import type { ReactNode } from 'react'
import { ArrowLeft, ChevronDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { TryCtaLink } from '@/components/try/try-cta'
import type { FaqItem } from '@/lib/faq'
import { cn } from '@/lib/utils'

export type Crumb = { name: string; href: string }

/** Visible breadcrumb trail for inner pages (matches BreadcrumbList JSON-LD). */
export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="مسار التنقل">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
        {items.map((item, index) => {
          const isLast = index === items.length - 1
          return (
            <li key={item.href} className="flex items-center gap-2">
              {isLast ? (
                <span aria-current="page" className="text-foreground">
                  {item.name}
                </span>
              ) : (
                <Link
                  href={item.href}
                  className="rounded-sm transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                >
                  {item.name}
                </Link>
              )}
              {!isLast && (
                <span aria-hidden className="text-border">
                  /
                </span>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

export function PageHero({
  title,
  lead,
  crumbs,
}: {
  title: string
  lead: string
  crumbs?: Crumb[]
}) {
  return (
    <section className="border-b border-border">
      <div className="container mx-auto max-w-5xl px-6 py-10 md:py-14">
        {crumbs ? <Breadcrumbs items={crumbs} /> : null}
        <h1 className="mt-4 max-w-3xl text-3xl md:text-[2.5rem] font-bold leading-[1.35] text-balance">
          {title}
        </h1>
        <p className="mt-4 max-w-3xl text-lg md:text-xl text-muted-foreground leading-8 text-pretty">
          {lead}
        </p>
      </div>
    </section>
  )
}

/** Always-visible Q&A list for short previews: scannable and crawlable. */
export function FaqList({
  items,
  headingLevel = 'h2',
}: {
  items: FaqItem[]
  headingLevel?: 'h2' | 'h3'
}) {
  const Heading = headingLevel
  return (
    <div className="border-t border-border">
      {items.map((item) => (
        <section key={item.id} id={item.id} className="border-b border-border py-5 md:py-6">
          <Heading className="text-xl font-bold text-balance">{item.question}</Heading>
          <p className="mt-2.5 max-w-[65ch] text-muted-foreground leading-8 text-pretty">
            {item.answer}
          </p>
        </section>
      ))}
    </div>
  )
}

/** Collapsible FAQ list: questions stay scannable, answers open on demand. */
export function FaqAccordion({ items }: { items: FaqItem[] }) {
  return (
    <div className="border-t border-border">
      {items.map((item) => (
        <details key={item.id} id={item.id} className="group border-b border-border">
          <summary className="flex min-h-[56px] cursor-pointer list-none items-start justify-between gap-4 py-4 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
            <h3 className="text-xl font-bold text-balance">{item.question}</h3>
            <ChevronDown
              className="mt-1 h-5 w-5 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none"
              aria-hidden
            />
          </summary>
          <p className="max-w-[65ch] pb-5 pe-8 text-muted-foreground leading-8 text-pretty">
            {item.answer}
          </p>
        </details>
      ))}
    </div>
  )
}

/** Primary next steps shared at the bottom of content pages.
 *  `onPrimary` inverts the buttons for use on a filled teal surface. */
export function CtaButtons({ tone = 'default' }: { tone?: 'default' | 'onPrimary' }) {
  const onPrimary = tone === 'onPrimary'
  return (
    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
      <Button
        asChild
        size="lg"
        className={cn(
          'min-h-[48px] text-base font-bold px-7',
          onPrimary &&
            'bg-cta-band-foreground text-cta-band hover:bg-cta-band-foreground/95 focus-visible:ring-cta-band-foreground',
        )}
      >
        <TryCtaLink>
          جرّب بحلقتي
          <ArrowLeft className="w-4 h-4" />
        </TryCtaLink>
      </Button>
      <Button
        asChild
        size="lg"
        variant="outline"
        className={cn(
          'min-h-[48px] text-base px-6 bg-transparent',
          onPrimary &&
            'border-cta-band-foreground text-cta-band-foreground hover:bg-cta-band-foreground hover:text-cta-band focus-visible:border-cta-band-foreground focus-visible:ring-cta-band-foreground',
        )}
      >
        <Link href="/auth/signup">إنشاء حساب جديد</Link>
      </Button>
    </div>
  )
}

/** Closing call to action used on inner pages. */
export function ClosingCta({
  title,
  line,
}: {
  title: string
  line: string
}) {
  return (
    <section className="border-t border-border">
      <div className="container mx-auto max-w-5xl px-6 py-10 md:py-12 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="max-w-[65ch] space-y-2">
          <h2 className="text-2xl md:text-3xl font-bold leading-snug text-balance">{title}</h2>
          <p className="max-w-[65ch] text-muted-foreground leading-7 text-pretty">{line}</p>
        </div>
        <div className="shrink-0">
          <CtaButtons />
        </div>
      </div>
    </section>
  )
}

/** Small inline link with a forward arrow, used to point to related pages. */
export function ArrowLink({
  href,
  children,
}: {
  href: string
  children: ReactNode
}) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1.5 rounded-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      {children}
      <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden />
    </Link>
  )
}
