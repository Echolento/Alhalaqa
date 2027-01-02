import type { ReactNode } from 'react'
import Link from 'next/link'
import { JsonLd } from '@/components/seo/json-ld'
import { ClosingCta, PageHero } from '@/components/marketing/page-parts'
import { MarketingShell } from '@/components/marketing/marketing-shell'
import { CONTACT_EMAIL, FEATURES_DESCRIPTION, FEATURES_TITLE, pageMetadata } from '@/lib/seo'
import {
  breadcrumbSchema,
  schemaGraph,
  webPageSchema,
} from '@/lib/structured-data'

export const metadata = pageMetadata({
  title: FEATURES_TITLE,
  description: FEATURES_DESCRIPTION,
  path: '/features',
})

const CRUMBS = [
  { name: 'الرئيسية', path: '/' },
  { name: 'المميزات', path: '/features' },
]

function FeatureSection({
  id,
  title,
  children,
}: {
  id: string
  title: string
  children: ReactNode
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="grid gap-4 border-t border-border pt-7 md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] md:gap-10"
    >
      <h2
        id={`${id}-title`}
        className="text-xl md:text-2xl font-bold leading-snug text-balance"
      >
        {title}
      </h2>
      <div className="max-w-[65ch] space-y-4 text-muted-foreground leading-8 [&>p]:max-w-[65ch]">
        {children}
      </div>
    </section>
  )
}

function Points({ items }: { items: string[] }) {
  return (
    <ul className="space-y-2.5">
      {items.map((item) => (
        <li key={item} className="flex gap-3">
          <span aria-hidden className="mt-3.5 h-1 w-1 shrink-0 rounded-full bg-muted-foreground" />
          <span className="text-pretty">{item}</span>
        </li>
      ))}
    </ul>
  )
}

export default function FeaturesPage() {
  return (
    <MarketingShell>
      <JsonLd
        data={schemaGraph([
          webPageSchema({
            path: '/features',
            name: FEATURES_TITLE,
            description: FEATURES_DESCRIPTION,
          }),
          breadcrumbSchema(CRUMBS),
        ])}
      />

      <PageHero
        title="مميزات الحلقة"
        lead="الحلقة تجمع إدارة الطلاب ومتابعة المستحقات والتواصل مع أولياء الأمور في مكان واحد. صُممت كل أداة فيها لتناسب عمل أكاديميات وحلقات القرآن الكريم على الهاتف والحاسوب، بالعربية ومن اليمين إلى اليسار."
        crumbs={[
          { name: 'الرئيسية', href: '/' },
          { name: 'المميزات', href: '/features' },
        ]}
      />

      <div className="container mx-auto max-w-5xl px-6 py-10 md:py-14">
        <div className="space-y-10 md:space-y-12">
          <FeatureSection id="students" title="تنظيم الطلاب والاشتراكات">
            <p>
              تبدأ المتابعة من قائمة نظيفة بأسماء الطلاب. عند إضافة طالب جديد تُطبَّق عليه قيمة
              الاشتراك الافتراضية وجدول الدفع العام، وبعدها يمكنك تعديل قيمة اشتراكه وجدولته
              وتاريخ استحقاقه من ملفه.
            </p>
            <Points
              items={[
                'إضافة فردية: الاسم ورقم واتساب ولي الأمر إن أردت، ثم البحث في القائمة بالاسم.',
                'استيراد من جهات الاتصال على أندرويد عبر Chrome أو التطبيق المثبت من Chrome، مع اختيار عدة طلاب وتعديل الأسماء وتمييز الأسماء الموجودة مسبقاً.',
                'تجربة سريعة بدون تسجيل: الصق قائمة أسماء (اسم في كل سطر، أو اسم وبعده رقم الهاتف) وشاهد حالة الدفع فوراً، ثم انقل الطلاب إلى حسابك.',
                'جداول دفع مرنة: أسبوعي، كل أسبوعين، أو شهري، مع يوم استحقاق موحد للطلاب الجدد يمكن تغييره لطالب بعينه.',
                'حالة «لم يبدأ بعد»: الطالب الذي لم يحن موعد أول فاتورة لا يظهر كمتأخر حتى يأتي تاريخ استحقاقه.',
                'المبالغ بالجنيه المصري (ج.م).',
              ]}
            />
          </FeatureSection>

          <FeatureSection id="tracking" title="متابعة يومية واضحة">
            <p>
              تعرض لوحة المعلم طلابك وحالة كل طالب في الفترة المختارة، فتعرف بنظرة واحدة من دفع
              ومن لم يدفع، وما الذي ينتظر قرارك.
            </p>
            <Points
              items={[
                'حالات واضحة لكل طالب: مدفوع، غير مدفوع، إيصال قيد المراجعة، أو لم يبدأ بعد.',
                'التنقل بين الفترات السابقة والحالية، وقائمة مستقلة بالمتأخرين عن الدفع.',
                'تحديد الدفع يدوياً والتراجع عنه إذا استلمت المبلغ نقداً أو حدث خطأ في التسجيل.',
                'ملف الطالب يعرض قيمة الاشتراك وموعد الاستحقاق وسجل الدفعات، ويمكنك تعديل الاشتراك من هناك.',
              ]}
            />
          </FeatureSection>

          <FeatureSection id="payment-link" title="رابط دفع خاص بكل ولي أمر">
            <p>
              بدلاً من مطاردة الإيصالات في محادثات واتساب، يحصل أولياء الأمور على مسار واضح
              للدفع والمتابعة.
            </p>
            <Points
              items={[
                'رابط تسجيل موحد: شارك رابطاً واحداً مع أولياء الأمور، يسجّلون برقم الهاتف ثم يدخلون كود المعلم. أو أرسل لكل طالب رابط دعوة خاصاً به.',
                'صفحة دفع لولي الأمر تعرض قيمة الاشتراك والفترة المستحقة والمبلغ، بالإضافة إلى رابط إنستاباي أو اسم الحساب الذي تضيفه في الإعدادات.',
                'رفع صورة الإيصال من الهاتف بعد التحويل، ومتابعة حالته: قيد المراجعة، مقبول، أو مرفوض.',
                'إشعارات لولي الأمر عند قبول الإيصال أو رفضه مع سبب الرفض، وعند حلول موعد الاستحقاق.',
              ]}
            />
          </FeatureSection>

          <FeatureSection id="receipts" title="مراجعة الإيصالات والتحقق منها">
            <p>
              الإيصال المرفوع ليس دفعة مؤكدة حتى تراجعه. تجمع قائمة «الإيصالات» كل ما ينتظر
              قرارك، فلا تختلط عليك المدفوعات المؤكدة بالوعود.
            </p>
            <Points
              items={[
                'زر «تحقق» يسجّل الفترة مدفوعة ويُرسل إشعاراً لولي الأمر.',
                'زر «رفض» يتطلب كتابة سبب واضح، وتبقى الفترة غير مدفوعة ويصل السبب إلى ولي الأمر.',
                'الإيصال قيد المراجعة لا يُحتسب ديناً متأخراً، ويتوقف معه التذكير التلقائي حتى تنتهي المراجعة.',
              ]}
            />
          </FeatureSection>

          <FeatureSection id="reminders" title="تذكيرات تلقائية ويدوية">
            <p>
              المتابعة المنتظمة أفضل من الرسائل المتقطعة، والحلقة تساعدك في التذكير دون أن تحوّل
              العلاقة مع أولياء الأمور إلى ملاحقة يومية.
            </p>
            <Points
              items={[
                'تذكير تلقائي لولي الأمر من يوم استحقاق الدفعة، ويتكرر يومياً حتى الدفع أو رفع إيصال قيد المراجعة.',
                'تنبيه للمعلم إذا تأخر طالب ثلاثة أيام أو أكثر، مع ملخص بالبريد الإلكتروني عند وجود متأخرات، وإشعار يومي في التطبيق للمتأخرين والإيصالات المعلقة والطلاب غير المرتبطين.',
                'زر «تذكير» يدوي يرسل إشعاراً فورياً لولي الأمر إذا كان قد فعّل الإشعارات.',
                'مشاركة التذكير عبر واتساب برسالة جاهزة تتضمن اسم الطالب وتفاصيل المستحق ورابط المتابعة، حتى لو لم يفعّل ولي الأمر الإشعارات.',
              ]}
            />
            <p className="text-sm leading-7">
              تحتاج التذكيرات التلقائية إلى أن يكون ولي الأمر قد ربط حسابه وفعّل الإشعارات على
              جهاز مثبّت.
            </p>
          </FeatureSection>

          <FeatureSection id="app" title="تطبيق على هاتفك">
            <p>
              الحلقة تطبيق ويب يمكن تثبيته على الشاشة الرئيسية، فلا تحتاج إلى متجر تطبيقات ولا
              إلى تحديث يدوي.
            </p>
            <Points
              items={[
                'أندرويد: ثبّت الحلقة من Chrome لتفتحها من أيقونة مستقلة، وليصل استيراد جهات الاتصال وإشعارات الدفع.',
                'آيفون: من Safari اضغط زر المشاركة ثم «إضافة إلى الشاشة الرئيسية».',
                'تصل إشعارات الدفع عبر التطبيق المثبت حتى والمتصفح مغلق.',
              ]}
            />
          </FeatureSection>

          <FeatureSection id="privacy" title="خصوصية بياناتك">
            <p>
              بيانات طلابك ومدفوعاتهم أمانة، والخصوصية جزء أساسي من طريقة عمل الحلقة.
            </p>
            <Points
              items={[
                'الاستضافة لدى Supabase في الاتحاد الأوروبي مع تشفير أثناء النقل والتخزين.',
                'بيانات طلابك ومدفوعاتك لا تظهر لمعلم آخر، ولا يطّلع عليها أحد من المشرفين إلا عند الحاجة للدعم الفني.',
                'لا نبيع بياناتك ولا نشاركها مع أطراف ثالثة لأغراض تسويقية.',
              ]}
            />
            <p className="text-sm leading-7">
              يمكنك مراجعة التفاصيل في{' '}
              <Link href="/privacy" className="rounded-sm text-primary hover:underline">
                سياسة الخصوصية
              </Link>
              ، أو طلب حذف حسابك عبر{' '}
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="rounded-sm text-primary hover:underline"
              >
                <span dir="ltr">{CONTACT_EMAIL}</span>
              </a>
              .
            </p>
          </FeatureSection>
        </div>
      </div>

      <ClosingCta
        title="جاهز تجرّب الحلقة بنفسك؟"
        line="التجربة تعمل بدون تسجيل، ويمكنك نقل طلابك إلى حسابك عندما تكون جاهزاً."
      />
    </MarketingShell>
  )
}
