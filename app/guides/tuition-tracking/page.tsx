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

const guide = guideBySlug('tuition-tracking')

export const metadata = pageMetadata({
  title: guide.title,
  description: guide.description,
  path: `/guides/${guide.slug}`,
})

export default function TuitionTrackingGuidePage() {
  return (
    <GuideArticle slug={guide.slug}>
      <GuideSection title="ابدأ بحصر الطلاب والاشتراكات">
        <GuideText>
          الخطوة الأولى هي بناء قائمة واحدة واضحة لكل طالب. خصص لكل اسم أربع معلومات أساسية:
        </GuideText>
        <GuidePoints
          items={[
            'اسم الطالب، ورقم واتساب ولي الأمر إن أردت إشعاره.',
            'قيمة الاشتراك التي يدفعها ولي الأمر كل دورة.',
            'جدول الدفع: أسبوعي، كل أسبوعين، أو شهري.',
            'تاريخ أول فاتورة، وهو الأساس الذي تُحسب عليه المواعيد التالية.',
          ]}
        />
        <GuideText>
          وحّد الجدول ما أمكن؛ إذا كان معظم طلابك شهريين فاجعل الشهري هو الأصل، واستثنِ الحالات
          الفردية. الجدول الموحد يسهّل المتابعة ويقلل الأخطاء.
        </GuideText>
      </GuideSection>

      <GuideSection title="اختر موعد استحقاق ثابتاً">
        <GuideText>
          موعد الاستحقاق هو اليوم الذي يصبح فيه اشتراك الفترة مستحقاً. للاشتراك الشهري يكون موعده
          افتراضياً أول الشهر التالي، أو اليوم الذي تحدده أنت؛ وللأسبوعي وكل أسبوعين يوم محدد من
          الأسبوع تختاره أنت. أخبر أولياء
          الأمور بهذا الموعد منذ البداية، واتفق معهم على طريقة الدفع، حتى لا يكون التذكير مفاجأة.
        </GuideText>
      </GuideSection>

      <GuideSection title="افصل بين الإيصال المرفوع والدفع المؤكد">
        <GuideText>
          رفع ولي الأمر لصورة الإيصال لا يعني أن الحساب سُدّد بعد؛ فالصورة قد تكون غير واضحة أو
          لمبلغ مختلف. اجعل لكل طالب حالة واحدة واضحة: مدفوع، غير مدفوع، قيد مراجعة الإيصال، أو
          لم يبدأ بعد. الإيصال المرفوع يحتاج إلى قرار منك، ولا يُحتسب ديناً متأخراً قبل ذلك.
        </GuideText>
      </GuideSection>

      <GuideSection title="راجع المستحقات في موعد ثابت">
        <GuideText>
          خصص وقتاً قصيراً ومتكرراً لمراجعة المستحقات، واتبع هذا الترتيب:
        </GuideText>
        <GuideSteps
          items={[
            'افتح قائمة الطلاب لفترة الاستحقاق الحالية.',
            'راجع أولاً الإيصالات التي تنتظر التحقق، فبعضها يحوّل طالباً من متأخر إلى مدفوع.',
            'ابدأ بأقدم المتأخرين، وأرسل رسالة قصيرة مهذبة تذكر بالمبلغ ورابط الدفع.',
            'سجّل أي دفعة نقدية فوراً، ولا تؤجلها إلى نهاية الشهر.',
          ]}
        />
        <GuideText>
          عشر دقائق كل أسبوع، أو مراجعة واحدة مع نهاية كل شهر، تكفي غالباً لتجنب تراكم المتأخرات.
        </GuideText>
      </GuideSection>

      <GuideSection title="وثّق كل دفعة">
        <GuideText>
          لكل دفعة تاريخ ومبلغ وطريقة دفع. اجعل الإيصال عادة ثابتة حتى للدفعات النقدية الصغيرة:
          صورة، أو رسالة تأكيد، أو تسجيل الحالة في الحلقة. الرجوع إلى سجل واضح يحميك من الخلافات
          عند تجديد الاشتراك أو مراجعة السنة.
        </GuideText>
      </GuideSection>

      <GuideSection title="كيف تساعدك الحلقة في ذلك؟">
        <GuideText>
          الحلقة تجمع الخطوات السابقة في مكان واحد: قائمة الطلاب، قيمة الاشتراك، موعد الاستحقاق،
          وحالة الدفع. تذكيرات أولياء الأمور تبدأ تلقائياً من يوم الاستحقاق، والإيصالات تنتظر
          قرارك في قائمة واحدة. وإذا أردت صياغة رسالة متابعة لطيفة، اقرأ دليلنا عن{' '}
          <Link
            href="/guides/payment-reminders"
            className="rounded-sm text-primary hover:underline"
          >
            كتابة تذكير الدفع لولي الأمر
          </Link>
          ، وتعرّف على بقية الأدوات في{' '}
          <Link href="/features" className="rounded-sm text-primary hover:underline">
            صفحة المميزات
          </Link>
          .
        </GuideText>
      </GuideSection>

      <GuideSection title="خلاصة">
        <GuideText>
          تنظيم المستحقات لا يحتاج نظاماً معقداً؛ يحتاج قائمة صادقة، وموعداً ثابتاً، ومراجعة
          منتظمة. ابدأ اليوم بقائمة طلابك، وحدد موعد الاستحقاق، واجعل مراجعة الإيصالات عادة
          أسبوعية.
        </GuideText>
      </GuideSection>
    </GuideArticle>
  )
}
