import Link from 'next/link'
import { JsonLd } from '@/components/seo/json-ld'
import { ClosingCta, PageHero } from '@/components/marketing/page-parts'
import { MarketingShell } from '@/components/marketing/marketing-shell'
import { ABOUT_DESCRIPTION, ABOUT_TITLE, CONTACT_EMAIL, pageMetadata } from '@/lib/seo'
import {
  breadcrumbSchema,
  schemaGraph,
  webPageSchema,
} from '@/lib/structured-data'

export const metadata = pageMetadata({
  title: ABOUT_TITLE,
  description: ABOUT_DESCRIPTION,
  path: '/about',
})

const CRUMBS = [
  { name: 'الرئيسية', path: '/' },
  { name: 'عن الحلقة', path: '/about' },
]

const PRINCIPLES = [
  {
    title: 'الوضوح قبل كل شيء',
    body: 'كل شاشة تجيب على سؤال عملي: من دفع؟ من لم يدفع؟ وما الخطوة التالية؟ بلا زحام ولا أرقام لا تعني شيئاً.',
  },
  {
    title: 'المعلم هو صاحب القرار',
    body: 'الحلقة تساعد في التنظيم والتذكير، لكن قبول الإيصال أو رفضه، وتحديد الدفع يدوياً، وكتابة الملاحظات تبقى بيد المعلم.',
  },
  {
    title: 'الخصوصية ليست اختياراً',
    body: 'بيانات الطلاب والمدفوعات خاصة بحسابك. لا نبيع البيانات ولا نشاركها لأغراض تسويقية، ونوضح مصادر البيانات ومزوّدي الخدمة في سياسة الخصوصية.',
  },
  {
    title: 'العربية أولاً',
    body: 'الواجهة مبنية للعربية ومن اليمين إلى اليسار، لأن مستخدميها يتحدثون العربية ويعملون بين دروسهم على هواتفهم.',
  },
]

export default function AboutPage() {
  return (
    <MarketingShell>
      <JsonLd
        data={schemaGraph([
          webPageSchema({
            path: '/about',
            name: ABOUT_TITLE,
            description: ABOUT_DESCRIPTION,
          }),
          breadcrumbSchema(CRUMBS),
        ])}
      />

      <PageHero
        title="عن الحلقة"
        lead="الحلقة منصة عربية صُممت لمعلمي القرآن الكريم الذين يديرون حلقاتهم بأنفسهم، لتكون متابعة الطلاب والمستحقات المالية واضحة وهادئة."
        crumbs={[
          { name: 'الرئيسية', href: '/' },
          { name: 'عن الحلقة', href: '/about' },
        ]}
      />

      <div className="container mx-auto max-w-5xl px-6 py-10 md:py-14">
        <div className="space-y-10 md:space-y-12">
          <section
            aria-labelledby="why-title"
            className="grid gap-4 border-t border-border pt-7 md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] md:gap-10"
          >
            <h2 id="why-title" className="text-xl md:text-2xl font-bold leading-snug text-balance">
              لماذا أنشأنا الحلقة؟
            </h2>
            <div className="max-w-[65ch] space-y-4 text-muted-foreground leading-8">
              <p>
                معلم القرآن الذي يدير حلقته الخاصة يتولى أكثر من مهمة: يعلّم، يتابع الطلاب،
                ويتواصل مع أولياء الأمور حول الاشتراكات. غالباً ما تتوزع هذه المتابعة بين رسائل
                واتساب ودفتر ورقي وملاحظات على الهاتف، فتضيع التفاصيل ويصبح السؤال عن الدفع
                محرجاً للطرفين.
              </p>
              <p>
                أنشأنا الحلقة لتجمع هذه الخيوط في مكان واحد: قائمة طلابك، قيمة كل اشتراك، موعده،
                وحالته. بهذا تعرف أين تقف مستحقاتك دون أن تقضي وقتاً في التجميع والمراجعة، ويبقى
                تركيزك على ما جئت من أجله: تعليم كتاب الله.
              </p>
            </div>
          </section>

          <section
            aria-labelledby="offer-title"
            className="grid gap-4 border-t border-border pt-7 md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] md:gap-10"
          >
            <h2 id="offer-title" className="text-xl md:text-2xl font-bold leading-snug text-balance">
              ماذا تقدم الحلقة؟
            </h2>
            <div className="max-w-[65ch] space-y-4 text-muted-foreground leading-8">
              <p>
                تقدم الحلقة أدوات مترابطة تغطي رحلة المستحقات من أولها إلى آخرها، يمكنك قراءة
                التفاصيل الكاملة عنها في{' '}
                <Link href="/features" className="rounded-sm text-primary hover:underline">
                  صفحة المميزات
                </Link>
                :
              </p>
              <ul className="space-y-2.5">
                {[
                  'إدارة الطلاب والاشتراكات بجداول دفع أسبوعية أو كل أسبوعين أو شهرية.',
                  'رابط دفع لولي الأمر لعرض المستحق ورفع إيصال التحويل.',
                  'مراجعة الإيصالات وقبولها أو رفضها مع إشعار ولي الأمر.',
                  'تذكيرات تلقائية من يوم الاستحقاق، وتذكير يدوي ومشاركة عبر واتساب.',
                  'تطبيق قابل للتثبيت على الهاتف تصله الإشعارات حتى والمتصفح مغلق.',
                ].map((item) => (
                  <li key={item} className="flex gap-3">
                    <span aria-hidden className="mt-3.5 h-1 w-1 shrink-0 rounded-full bg-muted-foreground" />
                    <span className="text-pretty">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section
            aria-labelledby="principles-title"
            className="grid gap-4 border-t border-border pt-7 md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] md:gap-10"
          >
            <h2 id="principles-title" className="text-xl md:text-2xl font-bold leading-snug text-balance">
              كيف نصمم الحلقة؟
            </h2>
            <div className="max-w-[65ch] space-y-6">
              {PRINCIPLES.map((principle) => (
                <div key={principle.title} className="space-y-1.5">
                  <h3 className="font-bold text-foreground">{principle.title}</h3>
                  <p className="max-w-[65ch] text-muted-foreground leading-8 text-pretty">{principle.body}</p>
                </div>
              ))}
            </div>
          </section>

          <section
            aria-labelledby="contact-title"
            className="grid gap-4 border-t border-border pt-7 md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] md:gap-10"
          >
            <h2 id="contact-title" className="text-xl md:text-2xl font-bold leading-snug text-balance">
              تواصل معنا
            </h2>
            <div className="max-w-[65ch] space-y-4 text-muted-foreground leading-8">
              <p>
                هل لديك سؤال أو ملاحظة أو اقتراح؟ نقرأ رسائلك على{' '}
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="rounded-sm text-primary hover:underline"
                >
                  <span dir="ltr">{CONTACT_EMAIL}</span>
                </a>
                . ويمكنك معرفة المزيد عن كيفية التعامل مع رسالتك في{' '}
                <Link href="/contact" className="rounded-sm text-primary hover:underline">
                  صفحة التواصل
                </Link>
                .
              </p>
            </div>
          </section>
        </div>
      </div>

      <ClosingCta
        title="تعرّف على الحلقة من الداخل"
        line="ابدأ التجربة بدون تسجيل، وشاهد كيف تبدو متابعة المستحقات عندما تكون في مكان واحد."
      />
    </MarketingShell>
  )
}
