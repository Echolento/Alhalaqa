import Link from 'next/link'
import {
  GuideArticle,
  GuidePoints,
  GuideSection,
  GuideSteps,
  GuideText,
} from '@/components/marketing/guide-layout'
import { guideBySlug } from '@/lib/guides'
import { pageMetadata } from '@/lib/seo'

const guide = guideBySlug('import-contacts')

export const metadata = pageMetadata({
  title: guide.title,
  description: guide.description,
  path: `/guides/${guide.slug}`,
})

export default function ImportContactsGuidePage() {
  return (
    <GuideArticle slug={guide.slug}>
      <GuideSection title="قبل أن تبدأ">
        <GuidePoints
          items={[
            'احفظ أسماء الطلاب في جهات اتصال هاتفك، مع رقم ولي الأمر إن أردت إشعاره.',
            'افتح الحلقة في Chrome على أندرويد، وليس من داخل متصفح واتساب أو إنستغرام، لأن المتصفحات المدمجة لا تستطيع فتح جهات الاتصال.',
            'من صفحة التجربة يعمل الاستيراد مباشرة في Chrome على أندرويد. أما من لوحة المعلم فيعمل داخل التطبيق المثبت من Chrome، فثبّته مرة واحدة إن لم تفعل.',
          ]}
        />
      </GuideSection>

      <GuideSection title="الاستيراد أثناء التجربة">
        <GuideText>
          يمكنك استيراد طلابك وأنت تجرّب الحلقة بدون تسجيل، ثم تنقلهم معك إلى حسابك لاحقاً:
        </GuideText>
        <GuideSteps
          items={[
            'افتح صفحة «جرّب الحلقة بحلقتك» في Chrome على أندرويد، ثم أكمل خطوة إعداد الرسوم.',
            'في خطوة الطلاب اضغط زر الاستيراد من جهات الاتصال.',
            'اختر من القائمة الطلاب أو أولياء الأمور الذين تريد إضافتهم. يمكنك اختيار أكثر من جهة اتصال.',
            'راجع قائمة الطلاب القادمة: من كان بلا اسم يظهر في الأعلى لتكتب له اسماً، وأزل علامة من لا تريد إضافته.',
            'اضغط زر الحفظ لإضافة الطلاب المحددين، ثم أكمل التجربة.',
          ]}
        />
      </GuideSection>

      <GuideSection title="الاستيراد من لوحة المعلم">
        <GuideText>
          بعد تثبيت الحلقة من Chrome، افتحها من الأيقونة على الشاشة الرئيسية، ثم اتبع الخطوات:
        </GuideText>
        <GuideSteps
          items={[
            'افتح قائمة الطلاب واضغط زر إضافة طالب.',
            'اضغط «إضافة من جهات الاتصال».',
            'اختر من قائمة هاتفك الطلاب الذين تريد إضافتهم. إن كان الطالب موجوداً مسبقاً ستظهر بجانبه علامة «موجود».',
            'راجع الأسماء وعدّل ما يحتاج تعديلاً، وأزل علامة من لا تريد إضافته.',
            'اضغط «إضافة المحدد» ليظهروا في قائمة طلابك.',
          ]}
        />
      </GuideSection>

      <GuideSection title="إذا لم يظهر زر الاستيراد">
        <GuideText>
          قد يكون المتصفح لا يدعم فتح جهات الاتصال، مثل Samsung Internet أو المتصفح المدمج داخل
          تطبيق. الحل هو فتح الرابط في Chrome على أندرويد، أو تثبيت الحلقة من Chrome ثم فتحها من
          أيقونتها. على الآيفون لا يتوفر استيراد جهات الاتصال؛ أضف الطلاب بالاسم ورقم واتساب ولي
          الأمر، أو الصق قائمة أسماء في صفحة التجربة.
        </GuideText>
      </GuideSection>

      <GuideSection title="ماذا يحدث لجهات الاتصال بعد الاستيراد؟">
        <GuideText>
          لا تصل الحلقة إلى دفتر عناوينك كله. أنت تختار الجهات التي تريدها من نافذة النظام، ثم
          تراجعها قبل الحفظ، ولا تُضاف إلا الأسماء التي تحددها. يمكنك قراءة المزيد عن حفظ البيانات
          في{' '}
          <Link href="/privacy" className="rounded-sm text-primary hover:underline">
            سياسة الخصوصية
          </Link>
          .
        </GuideText>
      </GuideSection>

      <GuideSection title="نصائح لقائمة طلاب مرتبة">
        <GuidePoints
          items={[
            'اكتب اسم الطالب بشكل موحد في جهات الاتصال، مثل الاسم الثلاثي، لتسهيل البحث لاحقاً.',
            'احفظ رقم ولي الأمر المسؤول عن الدفع، وليس رقم الطالب.',
            'بعد الاستيراد راجع قيمة الاشتراك وجدول الدفع لكل طالب من ملفه إن اختلف عن الإعدادات الافتراضية.',
            'أزل علامة أي جهة اتصال لا تخص الحلقة قبل الضغط على زر الحفظ.',
          ]}
        />
        <GuideText>
          لمعرفة بقية أدوات تنظيم الطلاب، زر{' '}
          <Link href="/features" className="rounded-sm text-primary hover:underline">
            صفحة المميزات
          </Link>
          .
        </GuideText>
      </GuideSection>

      <GuideSection title="خلاصة">
        <GuideText>
          الاستيراد يوفر وقت إدخال الأسماء يدوياً، لكن المراجعة السريعة قبل الحفظ هي ما يضمن قائمة
          نظيفة بلا تكرار أو أسماء ناقصة.
        </GuideText>
      </GuideSection>
    </GuideArticle>
  )
}
