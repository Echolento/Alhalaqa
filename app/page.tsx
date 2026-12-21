import Link from 'next/link'
import Image from 'next/image'
import {
  ArrowLeft,
  BellRing,
  CalendarClock,
  CheckCircle2,
  Clock,
  Contact,
  Link2,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { TryCtaLink } from '@/components/prototype/try-cta'

// The try-before-signup prototype only exists in dev; keep the landing CTA
// hidden in production builds so a stray merge can never 404.
const showTry = process.env.NODE_ENV !== 'production'

const FEATURES = [
  {
    icon: Contact,
    title: 'ابدأ من جهات اتصال موبايلك',
    body: 'أسماء طلابك وأرقامهم محفوظة على الموبايل بالفعل. اخترهم من جهات الاتصال وابدأ في دقيقة.',
  },
  {
    icon: Users,
    title: 'حالة كل طالب في نظرة',
    body: 'شوف مين دفع، ومين لسه عليه، ومين لسه ما بدأش — لكل طالب بمبلغ اشتراكه وموعد استحقاقه.',
  },
  {
    icon: Link2,
    title: 'لينك دفع لكل ولي أمر',
    body: 'ولي الأمر يفتح لينكه يشوف المستحق ويرفع صورة الإيصال، من غير رسايل ولا تجميع يدوي.',
  },
  {
    icon: BellRing,
    title: 'تذكيرات من غير متابعة',
    body: 'تنبيهات قبل الموعد وبعده بدل ما تفضل تفتكر مين دفع — قول لنا ننبّهه وإحنا نتولّى الباقي.',
  },
  {
    icon: CalendarClock,
    title: 'شهري أو أسبوعي',
    body: 'حدد السعر والجدول للحلقة كلها، وأول استحقاق لكل طالب بيتحسب تلقائياً بدون حسابات يدوية.',
  },
  {
    icon: ShieldCheck,
    title: 'بياناتك محفوظة وتفتحها من أي جهاز',
    body: 'طلابك ومدفوعاتهم في حسابك. بدّل الموبايل أو افتح من اللابتوب وهتلاقي كل حاجة زي ما هي.',
  },
] as const

const STEPS = [
  {
    title: 'اضبط السعر والجدول',
    body: 'حدد سعر الدورة وجدول الدفع للحلقة كلها — شهري أو أسبوعي. تقدر تعدّل بعدين.',
  },
  {
    title: 'ضيف طلابك',
    body: 'استوردهم من جهات اتصال موبايلك، أو الصق قائمتهم. رقم الموبايل اختياري.',
  },
  {
    title: 'تابع وذكّر',
    body: 'سجّل المدفوعات، ابعت لينكات الدفع لولياء الأمور، وسيب التذكيرات علينا.',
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

          <nav className="hidden md:flex items-center gap-6 text-sm text-muted-foreground" aria-label="أقسام الصفحة">
            <a href="#features" className="hover:text-foreground transition-colors">
              المزايا
            </a>
            <a href="#how" className="hover:text-foreground transition-colors">
              إزاي بتشتغل
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <Button asChild variant="ghost">
              <Link href="/auth/login">تسجيل الدخول</Link>
            </Button>
            {showTry ? (
              <Button asChild className="font-bold">
                <TryCtaLink>جرّب بحلقتي</TryCtaLink>
              </Button>
            ) : (
              <Button asChild className="font-bold">
                <Link href="/auth/signup">إنشاء حساب</Link>
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="container mx-auto max-w-6xl px-6 pt-14 pb-16 md:pt-24 md:pb-24">
          <div className="grid gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
            <div className="space-y-6">
              <h1 className="text-[clamp(2rem,4.5vw,3.5rem)] font-bold text-foreground leading-[1.25] text-balance">
                كل معلم قرآن يستحق
                <br />
                <span className="text-primary">أدوات تليق برسالته</span>
              </h1>
              <p className="text-lg md:text-xl text-muted-foreground max-w-xl leading-8 text-pretty">
                تابع مستحقاتك المالية بدون تعقيد، لتبقى متفرغاً لتعليم كتاب الله.
                سجّل طلابك مرة واحدة، وشوف مين دفع ومين لسه — من أي جهاز.
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                {showTry ? (
                  <>
                    <Button asChild size="lg" className="min-h-[48px] text-base font-bold px-7">
                      <TryCtaLink>
                        جرّب بحلقتي
                        <ArrowLeft className="w-4 h-4" />
                      </TryCtaLink>
                    </Button>
                    <Button
                      asChild
                      variant="outline"
                      size="lg"
                      className="min-h-[48px] text-base px-6 bg-transparent"
                    >
                      <Link href="/auth/signup">إنشاء حساب جديد</Link>
                    </Button>
                  </>
                ) : (
                  <>
                    <Button asChild size="lg" className="min-h-[48px] text-base font-bold px-7">
                      <Link href="/auth/signup">إنشاء حساب جديد</Link>
                    </Button>
                    <Button
                      asChild
                      variant="outline"
                      size="lg"
                      className="min-h-[48px] text-base px-6 bg-transparent"
                    >
                      <Link href="/auth/login">تسجيل الدخول</Link>
                    </Button>
                  </>
                )}
              </div>

              {showTry ? (
                <p className="text-sm text-muted-foreground">
                  تجربة بدون حساب — كل اللي تضيفه ينتقل معاك لما تسجّل.
                </p>
              ) : null}
            </div>

            {/* Product preview — illustrative roster */}
            <div
              className="rounded-lg border bg-card p-4 md:p-5 w-full max-w-md mx-auto lg:mx-0 lg:justify-self-end"
              aria-label="معاينة لقائمة الطلاب في التطبيق"
            >
              <div className="flex items-center justify-between gap-3 pb-3">
                <div>
                  <p className="font-bold">حلقتك</p>
                  <p className="text-xs text-muted-foreground">ديسمبر ٢٠٢٦ · معاينة توضيحية</p>
                </div>
                <span className="text-xs text-muted-foreground rounded-md bg-muted px-2 py-1">
                  ٤ طلاب
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-y border-border py-2.5 text-xs text-muted-foreground">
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

              <ul className="divide-y divide-border/70">
                {PREVIEW_ROWS.map((row) => {
                  const isPaid = row.state === 'paid'
                  const isWaiting = row.state === 'waiting'
                  return (
                    <li key={row.name} className="flex items-center gap-3 py-3">
                      <span className="shrink-0">
                        {isPaid ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-600" aria-hidden />
                        ) : isWaiting ? (
                          <Clock className="w-5 h-5 text-sky-600" aria-hidden />
                        ) : (
                          <Clock className="w-5 h-5 text-red-500" aria-hidden />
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
                      <span className="text-xs text-muted-foreground tabular-nums shrink-0">
                        ٢٥٠ ج.م
                      </span>
                    </li>
                  )
                })}
              </ul>
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="border-t border-border">
          <div className="container mx-auto max-w-6xl px-6 py-16 md:py-20">
            <div className="max-w-2xl space-y-3">
              <h2 className="text-2xl md:text-3xl font-bold text-balance">
                كل اللي محتاجه عشان تسيّر حلقتك
              </h2>
              <p className="text-muted-foreground leading-7 text-pretty">
                من أول ما تضيف الطلاب لحد آخر قسط في الشهر — من غير دفاتر ولا رسايل متفرقة.
              </p>
            </div>

            <div className="grid gap-x-10 gap-y-8 md:grid-cols-2 lg:grid-cols-3 mt-10">
              {FEATURES.map((feature) => (
                <div key={feature.title} className="border-t border-border pt-5 space-y-2">
                  <div className="flex items-center gap-2.5">
                    <feature.icon className="w-4 h-4 text-muted-foreground shrink-0" aria-hidden />
                    <h3 className="font-bold text-base">{feature.title}</h3>
                  </div>
                  <p className="text-sm text-muted-foreground leading-6 text-pretty">{feature.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="border-t border-border bg-muted/40">
          <div className="container mx-auto max-w-6xl px-6 py-16 md:py-20">
            <div className="max-w-2xl space-y-3">
              <h2 className="text-2xl md:text-3xl font-bold text-balance">
                إزاي تبدأ في ٣ خطوات
              </h2>
              <p className="text-muted-foreground leading-7 text-pretty">
                إعداد الحلقة مرة واحدة، وبعدها كل حاجة بتتمشي لوحدها.
              </p>
            </div>

            <ol className="grid gap-8 md:grid-cols-3 mt-10">
              {STEPS.map((step, i) => (
                <li key={step.title} className="space-y-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-card text-sm font-bold tabular-nums">
                    {i + 1}
                  </span>
                  <h3 className="font-bold text-lg">{step.title}</h3>
                  <p className="text-sm text-muted-foreground leading-6 text-pretty">{step.body}</p>
                </li>
              ))}
            </ol>

            {showTry ? (
              <div className="mt-12 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-lg border border-border bg-card px-5 py-4">
                <p className="text-sm leading-6 text-pretty">
                  <strong className="font-bold">جرّب الأول بحلقتك الحقيقية.</strong> بدون حساب —
                  وكل اللي تضيفه ينتقل معاك لما تسجّل.
                </p>
                <Button asChild className="min-h-[44px] font-bold shrink-0">
                  <TryCtaLink>
                    جرّب بحلقتي
                    <ArrowLeft className="w-4 h-4" />
                  </TryCtaLink>
                </Button>
              </div>
            ) : null}
          </div>
        </section>

        {/* Closing CTA */}
        <section className="container mx-auto max-w-6xl px-6 py-16 md:py-20">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="max-w-xl space-y-2">
              <h2 className="text-2xl md:text-3xl font-bold text-balance">
                جاهز ترتّب حلقتك؟
              </h2>
              <p className="text-muted-foreground leading-7 text-pretty">
                ابدأ بحلقتك الحقيقية النهارده — حساب واحد، وكل طلابك ومدفوعاتك في مكان واحد.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
              {showTry ? (
                <Button asChild size="lg" className="min-h-[48px] text-base font-bold px-7">
                  <TryCtaLink>جرّب بحلقتي</TryCtaLink>
                </Button>
              ) : null}
              <Button
                asChild
                size="lg"
                variant={showTry ? 'outline' : 'default'}
                className={`min-h-[48px] text-base px-6 ${showTry ? 'bg-transparent' : 'font-bold'}`}
              >
                <Link href="/auth/signup">إنشاء حساب جديد</Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border py-8">
        <div className="container mx-auto max-w-6xl px-6 text-center md:text-start text-sm text-muted-foreground">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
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
