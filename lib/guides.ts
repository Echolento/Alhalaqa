export type GuideMeta = {
  slug: string
  title: string
  /** Page H1 and article headline. */
  heading: string
  /** Meta description, 150-160 characters. */
  description: string
  /** Answer-first opening paragraph rendered under the H1. */
  lead: string
  publishedAt: string
  updatedAt: string
}

const PUBLISHED = '2026-12-29'

export const GUIDES: GuideMeta[] = [
  {
    slug: 'tuition-tracking',
    title: 'كيف تنظّم مستحقات حلقة القرآن؟ دليل عملي شامل للمعلمين',
    heading: 'كيف تنظّم مستحقات حلقة القرآن؟',
    description:
      'دليل عملي لتنظيم مستحقات حلقة القرآن: احصر الطلاب والاشتراكات، اختر موعد استحقاق ثابت، تابع الإيصالات، ووثّق كل دفعة حتى يبقى حسابك واضحاً أمامك دائماً.',
    lead:
      'تنظيم مستحقات الحلقة يبدأ من قائمة واحدة تجمع الطلاب وقيمة اشتراك كل طالب وجدول دفعه وموعد استحقاقه. بعد ذلك تتابع حالتين فقط: من دفع ومن لم يدفع، وتراجع الإيصالات أولاً بأول حتى لا تتراكم المتأخرات.',
    publishedAt: PUBLISHED,
    updatedAt: PUBLISHED,
  },
  {
    slug: 'payment-reminders',
    title: 'كيف تكتب تذكير دفع مهذباً لولي الأمر؟ قوالب ورسائل جاهزة',
    heading: 'كيف تكتب تذكير دفع مهذباً لولي الأمر؟',
    description:
      'قوالب رسائل جاهزة لتذكير أولياء الأمور بمستحقات حلقة القرآن، مع نصائح عن التوقيت والقناة وطريقة كتابة رسالة واضحة ومهذبة تحافظ على علاقة طيبة بالأسرة.',
    lead:
      'التذكير المهذب يذكر بالمبلغ والموعد ويعطي ولي الأمر خطوة واضحة للدفع، بلا عتاب ولا مقارنة بطلاب آخرين. الأفضل أن يكون قصيراً ومحدداً، وأن يصل في وقته عبر القناة التي يعرفها ولي الأمر.',
    publishedAt: PUBLISHED,
    updatedAt: PUBLISHED,
  },
  {
    slug: 'import-contacts',
    title: 'استيراد جهات الاتصال إلى الحلقة: دليل Chrome وأندرويد',
    heading: 'كيف تضيف طلابك إلى الحلقة من جهات اتصال الهاتف؟',
    description:
      'خطوات إضافة طلابك إلى الحلقة من جهات اتصال الهاتف على Chrome للأندرويد، مع بدائل مناسبة للآيفون وباقي المتصفحات، وكيف تراجع القائمة وتتجنب تكرار الأسماء.',
    lead:
      'إضافة الطلاب من جهات الاتصال متاحة على أندرويد عبر Chrome، سواء من صفحة التجربة أو من التطبيق المثبت من Chrome. تختار من جهات اتصالك، ثم تراجع الأسماء والأرقام وتضيف المحددين دفعة واحدة. على الآيفون وباقي المتصفحات أضف الطلاب بالاسم أو الصق قائمة أسماء.',
    publishedAt: PUBLISHED,
    updatedAt: PUBLISHED,
  },
]

export function guideBySlug(slug: string): GuideMeta {
  const guide = GUIDES.find((item) => item.slug === slug)
  if (!guide) throw new Error(`Unknown guide slug: ${slug}`)
  return guide
}

export function guidePath(slug: string): string {
  return `/guides/${slug}`
}
