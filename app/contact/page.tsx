import { JsonLd } from '@/components/seo/json-ld'
import { ArrowLink, PageHero } from '@/components/marketing/page-parts'
import { MarketingShell } from '@/components/marketing/marketing-shell'
import { CONTACT_DESCRIPTION, CONTACT_EMAIL, CONTACT_TITLE, pageMetadata } from '@/lib/seo'
import {
  breadcrumbSchema,
  schemaGraph,
  webPageSchema,
} from '@/lib/structured-data'

export const metadata = pageMetadata({
  title: CONTACT_TITLE,
  description: CONTACT_DESCRIPTION,
  path: '/contact',
})

const CRUMBS = [
  { name: 'الرئيسية', path: '/' },
  { name: 'تواصل معنا', path: '/contact' },
]

export default function ContactPage() {
  return (
    <MarketingShell>
      <JsonLd
        data={schemaGraph([
          webPageSchema({
            path: '/contact',
            name: CONTACT_TITLE,
            description: CONTACT_DESCRIPTION,
          }),
          breadcrumbSchema(CRUMBS),
        ])}
      />

      <PageHero
        title="تواصل معنا"
        lead="عندك سؤال عن الحلقة، أو مشكلة في حسابك، أو اقتراح يجعل المنصة أفضل؟ اكتب لنا على البريد الإلكتروني وسنعود إليك في أقرب وقت ممكن."
        crumbs={[
          { name: 'الرئيسية', href: '/' },
          { name: 'تواصل معنا', href: '/contact' },
        ]}
      />

      <div className="container mx-auto max-w-5xl px-6 py-10 md:py-14">
        <div className="grid gap-10 md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] md:gap-10">
          <div className="space-y-3">
            <h2 className="text-xl md:text-2xl font-bold leading-snug">البريد الإلكتروني</h2>
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="inline-block rounded-sm text-lg font-bold text-primary hover:underline focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <span dir="ltr">{CONTACT_EMAIL}</span>
            </a>
            <p className="text-sm leading-6 text-muted-foreground">
              هذه هي القناة الرسمية للدعم والاستفسارات وطلبات الخصوصية.
            </p>
          </div>

          <div className="space-y-10">
            <section aria-labelledby="before-title" className="space-y-3">
              <h2 id="before-title" className="text-xl font-bold">
                قبل أن تراسلنا
              </h2>
              <p className="max-w-[65ch] text-muted-foreground leading-8 text-pretty">
                قد تجد إجابتك جاهزة دون انتظار. راجع{' '}
                <ArrowLink href="/faq">الأسئلة الشائعة</ArrowLink> للأسئلة المتكررة عن الحساب
                والدفع والتذكيرات، أو تصفح{' '}
                <ArrowLink href="/guides">دليل المعلم</ArrowLink> للخطوات العملية.
              </p>
            </section>

            <section aria-labelledby="faster-title" className="space-y-3">
              <h2 id="faster-title" className="text-xl font-bold">
                كيف تسرّع الرد؟
              </h2>
              <ul className="max-w-[65ch] space-y-2.5 text-muted-foreground leading-8">
                {[
                  'راسلنا من نفس البريد الإلكتروني المسجّل به حسابك.',
                  'اكتب بريد الحساب أو اسم الحلقة في بداية الرسالة.',
                  'اشرح المشكلة والخطوات التي أدت إليها، وأرفق لقطة شاشة إن أمكن.',
                  'لطلب حذف الحساب: اكتب «حذف الحساب» في عنوان الرسالة.',
                ].map((item) => (
                  <li key={item} className="flex gap-3">
                    <span aria-hidden className="mt-3.5 h-1 w-1 shrink-0 rounded-full bg-muted-foreground" />
                    <span className="text-pretty">{item}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section aria-labelledby="uses-title" className="space-y-3">
              <h2 id="uses-title" className="text-xl font-bold">
                فيمَ يمكننا مساعدتك؟
              </h2>
              <p className="max-w-[65ch] text-muted-foreground leading-8 text-pretty">
                الدعم الفني واستعادة الحساب، وتصحيح بيانات الطلاب أو المدفوعات عند وجود خطأ،
                وطلبات الخصوصية وحذف الحساب، والملاحظات والاقتراحات التي تساعدنا على تحسين الحلقة
                لأكاديميات وحلقات القرآن الكريم.
              </p>
            </section>
          </div>
        </div>
      </div>
    </MarketingShell>
  )
}
