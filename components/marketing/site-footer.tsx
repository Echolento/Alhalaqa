import Link from 'next/link'
import { CONTACT_EMAIL } from '@/lib/seo'
import { FOOTER_COMPANY_LINKS, FOOTER_PRODUCT_LINKS, type NavLink } from '@/lib/navigation'

function FooterLinkColumn({
  title,
  links,
}: {
  title: string
  links: NavLink[]
}) {
  return (
    <nav aria-label={title} className="space-y-3">
      <p className="text-sm font-bold">{title}</p>
      <ul className="space-y-2 text-sm text-muted-foreground">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className="rounded-sm transition-colors hover:text-primary hover:underline focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}

/** Public footer with product, company, and legal links. */
export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-background">
      <div className="container mx-auto max-w-6xl px-6 py-10 md:py-12">
        <div className="grid gap-8 md:grid-cols-[1.5fr_1fr_1fr]">
          <div className="max-w-sm space-y-3">
            <p className="text-lg font-bold">الحلقة</p>
            <p className="text-sm leading-6 text-muted-foreground">
              منصة عربية لأكاديميات وحلقات القرآن الكريم لمتابعة الطلاب والمستحقات المالية بهدوء ووضوح.
            </p>
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="inline-block rounded-sm text-sm text-primary hover:underline focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <span dir="ltr">{CONTACT_EMAIL}</span>
            </a>
          </div>

          <FooterLinkColumn title="المنتج" links={FOOTER_PRODUCT_LINKS} />
          <FooterLinkColumn title="الحلقة" links={FOOTER_COMPANY_LINKS} />
        </div>

        <div className="mt-8 border-t border-border pt-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted-foreground">
          <p>جميع الحقوق محفوظة © {new Date().getFullYear()} الحلقة</p>
          <p>صُنع لأكاديميات وحلقات القرآن الكريم</p>
        </div>
      </div>
    </footer>
  )
}
