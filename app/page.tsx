import Link from 'next/link'
import Image from 'next/image'
import {
  ArrowLeft,
  BellRing,
  CheckCircle2,
  Clock,
  Contact,
  Link2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { TryCtaLink } from '@/components/prototype/try-cta'
import styles from './page.module.css'

// The try-before-signup prototype only exists in dev; keep the landing CTA
// hidden in production builds so a stray merge can never 404.
const showTry = process.env.NODE_ENV !== 'production'

const HIGHLIGHTS = [
  {
    icon: Contact,
    title: 'من جهات الاتصال',
    line: 'استورد طلابك من موبايلك.',
  },
  {
    icon: Link2,
    title: 'لينك دفع لكل ولي أمر',
    line: 'يدفع ويرفع الإيصال بنفسه.',
  },
  {
    icon: BellRing,
    title: 'تذكيرات تلقائية',
    line: 'قبل الموعد وبعده.',
  },
] as const

const PREVIEW_ROWS = [
  { name: 'أحمد محمد', state: 'paid', meta: 'مدفوع' },
  { name: 'سارة علي', state: 'paid', meta: 'مدفوع' },
  { name: 'خالد محمود', state: 'due', meta: 'متأخر ٣ أيام' },
  { name: 'يوسف حسن', state: 'waiting', meta: 'لم يبدأ بعد' },
] as const

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="border-b border-border bg-background sticky top-0 z-40">
        <div className="container mx-auto max-w-6xl px-6 py-3 flex items-center justify-between gap-3">
          <Link
            href="/"
            className="flex items-center gap-2.5 shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <span className="w-11 h-11 bg-card border border-border rounded-lg flex items-center justify-center p-1">
              <Image src="/Logo.png" alt="الحلقة" width={36} height={36} className="object-contain" />
            </span>
            <span className="font-bold text-lg">الحلقة</span>
          </Link>

          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" className={styles.press}>
              <Link href="/auth/login">تسجيل الدخول</Link>
            </Button>
            {showTry ? (
              <Button asChild className={`font-bold ${styles.press}`}>
                <TryCtaLink>جرّب بحلقتي</TryCtaLink>
              </Button>
            ) : (
              <Button asChild className={`font-bold ${styles.press}`}>
                <Link href="/auth/signup">إنشاء حساب</Link>
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero — side by side from 880px, stacked centred below */}
        <section className="container mx-auto max-w-6xl px-6 py-12 md:py-20">
          <div className="grid gap-10 min-[880px]:grid-cols-[1.05fr_0.95fr] min-[880px]:items-center min-[880px]:gap-12">
            <div className="space-y-5 text-center min-[880px]:text-start">
              <h1 className="text-[clamp(2rem,4vw,3.25rem)] font-bold text-foreground leading-[1.25] text-balance">
                كل معلم قرآن يستحق
                <br />
                <span className="text-primary">أدوات تليق برسالته</span>
              </h1>
              <p className="text-lg md:text-xl text-muted-foreground max-w-xl mx-auto min-[880px]:mx-0 leading-8 text-pretty">
                تابع مستحقاتك المالية بدون تعقيد، لتبقى متفرغاً لتعليم كتاب الله.
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center min-[880px]:justify-start gap-3 pt-1">
                {showTry ? (
                  <>
                    <Button
                      asChild
                      size="lg"
                      className={`min-h-[48px] text-base font-bold px-7 ${styles.press}`}
                    >
                      <TryCtaLink>
                        جرّب بحلقتي
                        <ArrowLeft className="w-4 h-4" />
                      </TryCtaLink>
                    </Button>
                    <Button
                      asChild
                      variant="outline"
                      size="lg"
                      className={`min-h-[48px] text-base px-6 bg-transparent ${styles.press}`}
                    >
                      <Link href="/auth/signup">إنشاء حساب جديد</Link>
                    </Button>
                  </>
                ) : (
                  <>
                    <Button
                      asChild
                      size="lg"
                      className={`min-h-[48px] text-base font-bold px-7 ${styles.press}`}
                    >
                      <Link href="/auth/signup">إنشاء حساب جديد</Link>
                    </Button>
                    <Button
                      asChild
                      variant="outline"
                      size="lg"
                      className={`min-h-[48px] text-base px-6 bg-transparent ${styles.press}`}
                    >
                      <Link href="/auth/login">تسجيل الدخول</Link>
                    </Button>
                  </>
                )}
              </div>
            </div>

            {/* Product preview — illustrative roster */}
            <div
              className={`${styles.wrap} w-full max-w-md mx-auto min-[880px]:mx-0 min-[880px]:justify-self-end`}
              aria-label="معاينة لقائمة الطلاب في التطبيق"
            >
              <div className={`${styles.surface} rounded-lg border bg-card p-4 md:p-5`}>
                <div className={`${styles.header} flex items-center justify-between gap-3 pb-3`}>
                  <div>
                    <p className="font-bold">حلقتك</p>
                    <p className="text-xs text-muted-foreground">ديسمبر ٢٠٢٦ · معاينة توضيحية</p>
                  </div>
                  <span className="text-xs text-muted-foreground rounded-md bg-muted px-2 py-1">
                    ٤ طلاب
                  </span>
                </div>

                <div
                  className={`${styles.summary} flex flex-wrap items-center gap-x-4 gap-y-1 border-y border-border py-2.5 text-xs text-muted-foreground`}
                >
                  <span>
                    <strong className="text-foreground tabular-nums">٢</strong> دفعوا
                  </span>
                  <span>
                    <strong className="text-foreground tabular-nums">١</strong> لسه عليهم
                  </span>
                  <span>
                    <strong className="text-foreground tabular-nums">١</strong> لم يبدأ بعد
                  </span>
                  <span className="ms-auto">
                    الاشتراك <strong className="text-foreground tabular-nums">٢٥٠ ج.م</strong>
                  </span>
                </div>

                <div className={styles.progressTrack} aria-hidden>
                  <div className={styles.progressFill} />
                </div>

                <ul className="divide-y divide-border/70">
                  {PREVIEW_ROWS.map((row) => {
                    const isPaid = row.state === 'paid'
                    const isWaiting = row.state === 'waiting'
                    return (
                      <li key={row.name} className={`${styles.row} flex items-center gap-3 py-3`}>
                        <span className="shrink-0">
                          {isPaid ? (
                            <CheckCircle2
                              className={`${styles.statusIcon} w-5 h-5 text-emerald-600`}
                              aria-hidden
                            />
                          ) : isWaiting ? (
                            <Clock
                              className={`${styles.statusIcon} w-5 h-5 text-sky-600`}
                              aria-hidden
                            />
                          ) : (
                            <Clock
                              className={`${styles.statusIcon} w-5 h-5 text-red-500`}
                              aria-hidden
                            />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="font-bold text-sm truncate">{row.name}</p>
                          <p
                            className={
                              isPaid
                                ? 'text-xs text-emerald-700'
                                : isWaiting
                                  ? 'text-xs text-sky-700'
                                  : 'text-xs text-red-600'
                            }
                          >
                            {row.meta}
                          </p>
                        </div>
                        <span
                          className={`${styles.price} text-xs text-muted-foreground tabular-nums shrink-0`}
                        >
                          ٢٥٠ ج.م
                        </span>
                      </li>
                    )
                  })}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Three quiet highlights */}
        <section className="border-t border-border">
          <div className="container mx-auto max-w-6xl px-6 py-12 md:py-16">
            <h2 className="text-xl md:text-2xl font-bold text-balance">كل حاجة في مكان واحد</h2>
            <div className="grid gap-6 md:grid-cols-3 mt-7">
              {HIGHLIGHTS.map((item) => (
                <div key={item.title} className="border-t border-border pt-4 space-y-1.5">
                  <div className="flex items-center gap-2">
                    <item.icon className="w-4 h-4 text-muted-foreground shrink-0" aria-hidden />
                    <h3 className="font-bold">{item.title}</h3>
                  </div>
                  <p className="text-sm text-muted-foreground leading-6">{item.line}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Closing CTA */}
        <section className="border-t border-border">
          <div className="container mx-auto max-w-6xl px-6 py-10 md:py-12 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <h2 className="text-xl md:text-2xl font-bold text-balance">
              جاهز ترتّب حلقتك؟
            </h2>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
              {showTry ? (
                <Button
                  asChild
                  size="lg"
                  className={`min-h-[48px] text-base font-bold px-7 ${styles.press}`}
                >
                  <TryCtaLink>جرّب بحلقتي</TryCtaLink>
                </Button>
              ) : null}
              <Button
                asChild
                size="lg"
                variant={showTry ? 'outline' : 'default'}
                className={`min-h-[48px] text-base px-6 ${showTry ? 'bg-transparent' : 'font-bold'} ${styles.press}`}
              >
                <Link href="/auth/signup">إنشاء حساب جديد</Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border py-6">
        <div className="container mx-auto max-w-6xl px-6 text-sm text-muted-foreground">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <p>جميع الحقوق محفوظة © {new Date().getFullYear()} الحلقة</p>
            <div className="flex items-center gap-4">
              <Link href="/privacy" className="hover:text-primary hover:underline transition-colors">
                سياسة الخصوصية
              </Link>
              <span className="text-border" aria-hidden>
                |
              </span>
              <Link href="/terms" className="hover:text-primary hover:underline transition-colors">
                شروط الاستخدام
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
