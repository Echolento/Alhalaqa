import Link from 'next/link'
import {
  ArrowLeft,
  BellRing,
  CheckCircle2,
  Clock,
  Contact,
  Link2,
  ReceiptText,
  Smartphone,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { TryCtaLink } from '@/components/try/try-cta'
import { JsonLd } from '@/components/seo/json-ld'
import { MarketingShell } from '@/components/marketing/marketing-shell'
import { ArrowLink, CtaButtons, FaqList } from '@/components/marketing/page-parts'
import { homePageGraph } from '@/lib/structured-data'
import { homeFaqItems } from '@/lib/faq'
import {
  DEFAULT_KEYWORDS,
  HOME_DESCRIPTION,
  HOME_TITLE,
  pageMetadata,
} from '@/lib/seo'
import styles from './page.module.css'

export const metadata = pageMetadata({
  title: HOME_TITLE,
  description: HOME_DESCRIPTION,
  path: '/',
  keywords: DEFAULT_KEYWORDS,
})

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
    icon: ReceiptText,
    title: 'إيصالات واضحة قابلة للمراجعة',
    line: 'لا تُسجَّل الدفعة إلا بعد التأكد منها.',
  },
  {
    icon: BellRing,
    title: 'تذكيرات تلقائية',
    line: 'من يوم الاستحقاق.',
  },
  {
    icon: Smartphone,
    title: 'يعمل كتطبيق على هاتفك',
    line: 'تصلك الإشعارات حتى والمتصفح مغلق.',
  },
] as const

const PREVIEW_ROWS = [
  { name: 'أحمد محمد', state: 'paid', meta: 'مدفوع' },
  { name: 'سارة علي', state: 'paid', meta: 'مدفوع' },
  { name: 'خالد محمود', state: 'due', meta: 'متأخر ٣ أيام' },
  { name: 'يوسف حسن', state: 'waiting', meta: 'لم يبدأ بعد' },
] as const

const QUICK_FACTS = [
  { term: 'لمن صُممت؟', detail: 'معلمو القرآن الذين يديرون حلقاتهم بأنفسهم.' },
  { term: 'جداول الدفع', detail: 'أسبوعي، كل أسبوعين، أو شهري.' },
  { term: 'العملة', detail: 'الجنيه المصري (ج.م).' },
  { term: 'البداية', detail: 'تجربة بدون تسجيل، ثم حساب مجاني.' },
] as const

// The second sentence of the definition, shown as its three parallel clauses
// so the benefit reads as a short list instead of a wall. Wording kept as written.
const HELPS_ROWS = [
  'معرفة من دفع ومن تأخر',
  'إرسال رابط دفع لكل ولي أمر ليرفع إيصال التحويل',
  'متابعة كل ذلك بهدوء بدون رسائل متفرقة أو دفاتر ورقية',
] as const

const HOW_STEPS = [
  {
    title: 'اضبط إعدادات الرسوم',
    body:
      'اختر جدول الدفع: أسبوعي، كل أسبوعين، أو شهري، وحدد يوم الاستحقاق وقيمة الاشتراك الافتراضية. أضف رابط إنستاباي أو اسم الحساب الذي يدفع إليه أولياء الأمور.',
  },
  {
    title: 'أضف طلابك',
    body:
      'أدخل الطلاب واحداً تلو الآخر، أو الصق قائمة بأسمائهم، أو استوردهم من جهات اتصال هاتفك على Chrome للأندرويد. لكل طالب قيمة اشتراك وموعد استحقاق يمكن تعديلهما لاحقاً.',
  },
  {
    title: 'شارك رابط الدفع مع أولياء الأمور',
    body:
      'ادعُ أولياء الأمور برابط تسجيل واحد وكود المعلم، أو برابط دعوة خاص لكل طالب. يسجّل ولي الأمر برقم هاتفه، يرى المستحق، يدفع عبر إنستاباي، ثم يرفع صورة الإيصال.',
  },
  {
    title: 'راجع الإيصالات وتابع',
    body:
      'يصلك إشعار عند رفع إيصال جديد. بالتحقق من الإيصال تُسجَّل الفترة مدفوعة ويصل إشعار لولي الأمر، أو ترفضه مع كتابة السبب. ويمكنك أيضاً تحديد الدفع يدوياً إذا وصل المبلغ نقداً.',
  },
] as const

const PAGE_INDEX = [
  { href: '#features', label: 'المميزات' },
  { href: '#how-it-works', label: 'كيف تعمل' },
  { href: '#faq', label: 'الأسئلة' },
] as const

export default function HomePage() {
  const faqs = homeFaqItems()

  return (
    <MarketingShell>
      <JsonLd data={homePageGraph()} />

      {/* Hero — side by side from 880px, stacked centred below */}
      <section className="container mx-auto max-w-6xl px-6 py-12 md:py-20">
        <div className="grid gap-10 min-[880px]:grid-cols-[1.05fr_0.95fr] min-[880px]:items-center min-[880px]:gap-12">
          <div className="space-y-5 text-center min-[880px]:text-start">
            <h1 className="text-[clamp(2rem,4vw,3.25rem)] font-bold text-foreground leading-[1.25] text-balance">
              كل معلم قرآن يستحق
              <br />
              <span className="text-primary">أدوات تليق برسالته</span>
            </h1>
            <p className="mx-auto max-w-xl text-lg md:text-xl text-muted-foreground leading-8 text-pretty min-[880px]:mx-0">
              تابع مستحقاتك المالية بدون تعقيد، لتبقى متفرغاً لتعليم كتاب الله.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center min-[880px]:justify-start gap-3 pt-1">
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
                  <p className="text-xs text-muted-foreground">بيانات تجريبية · معاينة توضيحية</p>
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

      {/* Mobile-only in-page index: the header stays a single logo bar. */}
      <nav aria-label="فهرس الصفحة" className="md:hidden">
        <div className="container mx-auto max-w-6xl px-6 pb-4">
          <ul className="flex flex-wrap items-center gap-2">
            {PAGE_INDEX.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  className="inline-flex min-h-[44px] items-center rounded-md border border-border bg-card px-4 text-sm font-bold text-foreground transition-colors hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </nav>

      {/* Capabilities — one merged band; tools band folded in here. */}
      <section id="features" className="scroll-mt-6 border-t border-border" aria-labelledby="features-title">
        <div className="container mx-auto max-w-6xl px-6 py-12 md:py-16">
          <h2 id="features-title" className="text-xl md:text-2xl font-bold text-balance">
            كل حاجة في مكان واحد
          </h2>
          <div className="mt-8 grid gap-x-8 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
            {HIGHLIGHTS.map((item) => (
              <div key={item.title} className="flex gap-3">
                <span
                  className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground"
                  aria-hidden
                >
                  <item.icon className="h-4 w-4" />
                </span>
                <div className="space-y-1">
                  <h3 className="font-bold text-balance">{item.title}</h3>
                  <p className="max-w-[65ch] text-sm text-muted-foreground leading-6 text-pretty">
                    {item.line}
                  </p>
                </div>
              </div>
            ))}
            <div className="flex items-start pt-1 sm:items-center sm:pt-0">
              <ArrowLink href="/features">شاهد كل المميزات</ArrowLink>
            </div>
          </div>
        </div>
      </section>

      {/* What is Alhalaqa — answer-first definition for readers and AI answers.
          One sheet with a clear skim path: question → definition statement →
          what it helps you do → supporting prose → quick facts. */}
      <section aria-labelledby="what-is-title">
        <div className="container mx-auto max-w-6xl px-6 py-12 md:py-16">
          <div className="rounded-lg border border-border bg-card p-6 md:p-10">
            <div className="max-w-3xl">
              <h2
                id="what-is-title"
                className="text-xl md:text-2xl font-bold text-balance"
              >
                ما هي الحلقة؟
              </h2>

              <p className="mt-5 text-2xl md:text-[1.75rem] font-semibold leading-[1.65] text-foreground text-pretty">
                الحلقة منصة عربية لمعلمي القرآن الكريم لمتابعة الطلاب والمستحقات المالية في مكان
                واحد.
              </p>

              <ul className="mt-5 md:mt-6 space-y-2.5 md:space-y-3">
                {HELPS_ROWS.map((row) => (
                  <li
                    key={row}
                    className="flex gap-3 text-base md:text-lg leading-8 text-foreground"
                  >
                    <span
                      className="mt-[0.8rem] h-1.5 w-1.5 shrink-0 rounded-full bg-muted-foreground/60"
                      aria-hidden
                    />
                    <span className="text-pretty">{row}</span>
                  </li>
                ))}
              </ul>

              <p className="mt-6 md:mt-7 max-w-[68ch] text-[0.9375rem] leading-7 text-muted-foreground text-pretty">
                إذا كنت تدير حلقة قرآن بنفسك، فأنت تتعامل كل فترة مع أسماء وقيم اشتراك ومواعيد
                استحقاق مختلفة. تجمع الحلقة هذه التفاصيل في لوحة واحدة: تضبط جدول الدفع وقيمة
                الاشتراك الافتراضية، تضيف طلابك، ثم تتابع الإيصالات والتذكيرات من المكان نفسه. صُممت
                المنصة لمعلم القرآن المستقل الذي يريد أداة واضحة تحترم وقته وتبقيه متفرغاً لرسالته.
              </p>
            </div>

            <dl className="mt-8 grid gap-x-8 gap-y-5 border-t border-border pt-7 sm:grid-cols-2 lg:grid-cols-4">
              {QUICK_FACTS.map((fact) => (
                <div key={fact.term}>
                  <dt className="text-[0.8125rem] font-bold leading-5 text-muted-foreground">
                    {fact.term}
                  </dt>
                  <dd className="mt-1.5 text-[0.9375rem] leading-6 text-foreground text-pretty">
                    {fact.detail}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* How it works — one vertical numbered sequence, larger numerals */}
      <section id="how-it-works" className="scroll-mt-6" aria-labelledby="how-title">
        <div className="container mx-auto max-w-6xl px-6 py-12 md:py-16">
          <div className="max-w-2xl space-y-3">
            <h2 id="how-title" className="text-xl md:text-2xl font-bold text-balance">
              كيف تعمل الحلقة؟
            </h2>
            <p className="max-w-[65ch] text-muted-foreground leading-8 text-pretty">
              أربع خطوات تفصلك عن متابعة واضحة لمستحقات حلقتك، من أول إعداد حتى مراجعة الإيصالات.
            </p>
          </div>

          <ol className="mt-10 max-w-3xl space-y-9 md:space-y-10">
            {HOW_STEPS.map((step, index) => (
              <li
                key={step.title}
                className="grid grid-cols-[2.75rem_minmax(0,1fr)] gap-4 md:grid-cols-[4rem_minmax(0,1fr)] md:gap-6"
              >
                <span
                  className="text-3xl md:text-4xl font-bold leading-none text-primary tabular-nums"
                  aria-hidden
                >
                  {index + 1}
                </span>
                <div>
                  <h3 className="text-lg md:text-xl font-bold text-balance">{step.title}</h3>
                  <p className="mt-2 max-w-[65ch] text-muted-foreground leading-8 text-pretty">
                    {step.body}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* FAQ preview — three questions not already answered above */}
      <section
        id="faq"
        className="scroll-mt-6 bg-primary/[0.07] dark:bg-primary/5"
        aria-labelledby="faq-title"
      >
        <div className="container mx-auto max-w-5xl px-6 py-12 md:py-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <h2 id="faq-title" className="text-xl md:text-2xl font-bold text-balance">
              أسئلة يتكرر السؤال عنها
            </h2>
            <ArrowLink href="/faq">كل الأسئلة الشائعة</ArrowLink>
          </div>
          <div className="mt-7">
            <FaqList items={faqs} headingLevel="h3" />
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="bg-cta-band text-cta-band-foreground">
        <div className="container mx-auto max-w-6xl px-6 py-12 md:py-16 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <h2 className="text-2xl md:text-3xl font-bold leading-snug text-balance">
            جاهز ترتّب حلقتك؟
          </h2>
          <div className="shrink-0">
            <CtaButtons tone="onPrimary" />
          </div>
        </div>
      </section>
    </MarketingShell>
  )
}
