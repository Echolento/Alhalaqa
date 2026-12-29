import Link from 'next/link'
import Image from 'next/image'
import { Button } from '@/components/ui/button'
import { TryCtaLink } from '@/components/try/try-cta'
import { PRIMARY_NAV } from '@/lib/navigation'

/**
 * Shared top bar for public marketing pages: brand, secondary nav, and the
 * two primary actions (login / try the demo). The section nav scrolls
 * horizontally on narrow screens instead of collapsing behind a menu.
 */
export function SiteHeader() {
  return (
    <>
      <header className="border-b border-border bg-background sticky top-0 z-40">
        <div className="container mx-auto max-w-6xl px-6 py-3 flex items-center justify-between gap-3">
          <Link
            href="/"
            aria-label="الحلقة — الصفحة الرئيسية"
            className="shrink-0 rounded-md focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <Image
              src="/Logo.png"
              alt="الحلقة"
              width={48}
              height={48}
              className="h-12 w-12 object-contain block"
            />
          </Link>

          <div className="flex items-center gap-2">
            <Button
              asChild
              variant="ghost"
              className="min-h-[44px] [transition:transform_160ms_var(--ease-out-strong)] active:scale-[0.97] motion-reduce:active:scale-100"
            >
              <Link href="/auth/login">تسجيل الدخول</Link>
            </Button>
            <Button
              asChild
              className="min-h-[44px] font-bold [transition:transform_160ms_var(--ease-out-strong)] active:scale-[0.97] motion-reduce:active:scale-100"
            >
              <TryCtaLink>جرّب بحلقتي</TryCtaLink>
            </Button>
          </div>
        </div>
      </header>

      <nav aria-label="التنقل الرئيسي" className="border-b border-border bg-background">
        <div className="container mx-auto max-w-6xl px-6">
          <ul className="flex items-center gap-5 overflow-x-auto py-2.5 text-sm whitespace-nowrap [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {PRIMARY_NAV.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="rounded-sm text-muted-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </nav>
    </>
  )
}
