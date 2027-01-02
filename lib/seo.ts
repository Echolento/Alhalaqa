import type { Metadata } from 'next'
import { GUIDES, guidePath } from '@/lib/guides'

/**
 * Canonical site URL. Production serves the www host (the bare domain
 * redirects there), so a configured bare-domain value is normalized to www.
 * Local checks and non-production hosts can still override it.
 */
export function normalizeSiteUrl(raw?: string): string {
  const fallback = 'https://www.alhalaqa.com'
  const trimmed = (raw || '').trim().replace(/\/+$/, '')
  if (!trimmed) return fallback
  try {
    const url = new URL(trimmed)
    if (url.hostname === 'alhalaqa.com') url.hostname = 'www.alhalaqa.com'
    return url.toString().replace(/\/+$/, '')
  } catch {
    return fallback
  }
}

export const SITE_URL = normalizeSiteUrl(process.env.NEXT_PUBLIC_SITE_URL)

export const SITE_NAME = 'Alhalaqa'
export const SITE_NAME_AR = 'الحلقة'
export const CONTACT_EMAIL = 'hello@alhalaqa.com'

export const HOME_TITLE =
  'الحلقة | متابعة مدفوعات أكاديميات القرآن وإدارة الطلاب'
export const HOME_DESCRIPTION =
  'الحلقة منصة عربية لأكاديميات القرآن لمتابعة المستحقات المالية: استورد طلابك من هاتفك، أرسل رابط دفع لكل ولي أمر، وفعّل التذكيرات التلقائية من يوم الاستحقاق.'

export const TRY_TITLE = 'جرّب الحلقة بأكاديميتك | إدارة الطلاب ومتابعة المستحقات'
export const TRY_DESCRIPTION =
  'جرّب الحلقة في ثلاث خطوات بدون تسجيل: أضف طلابك، حدّد قيمة الاشتراك، وشاهد حالة الدفع والمستحقات مباشرة، ثم انقل بياناتك إلى حساب أكاديميتك عندما تكون جاهزاً.'

export const FEATURES_TITLE =
  'مميزات الحلقة | إدارة طلاب أكاديميات القرآن والمدفوعات'
export const FEATURES_DESCRIPTION =
  'تعرّف على مميزات الحلقة لأكاديميات القرآن: إدارة الطلاب والاشتراكات، رابط دفع خاص بكل ولي أمر، مراجعة الإيصالات، تذكيرات تلقائية وتطبيق قابل للتثبيت على الهاتف.'

export const FAQ_TITLE =
  'الأسئلة الشائعة عن الحلقة | إجابات واضحة لأكاديميات القرآن'
export const FAQ_DESCRIPTION =
  'إجابات واضحة عن الحلقة: كيف تجرّبها بدون تسجيل، تضيف طلابك، يدفع ولي الأمر، تراجع الإيصالات، تصل التذكيرات، وتحمي بياناتك. كل ما تحتاجه أكاديميتك قبل البدء.'

export const ABOUT_TITLE =
  'عن الحلقة | أدوات عملية هادئة تساعد أكاديميات القرآن الكريم'
export const ABOUT_DESCRIPTION =
  'تعرّف على منصة الحلقة: لماذا أنشأناها لأكاديميات القرآن، وكيف نجمع إدارة الطلاب ومتابعة المستحقات في مكان واحد يحترم وقت القائمين عليها وخصوصية بياناتهم بوضوح.'

export const CONTACT_TITLE =
  'تواصل معنا | فريق منصة الحلقة لأكاديميات القرآن الكريم'
export const CONTACT_DESCRIPTION =
  'عندك سؤال عن الحلقة أو مشكلة في حسابك أو اقتراح لتطوير المنصة؟ تواصل مع فريق الحلقة عبر البريد الإلكتروني، وأرسل بريد حسابك ووصف المشكلة لنقدر نساعدك بسرعة.'

export const GUIDES_TITLE =
  'دليل المعلم | مقالات لتنظيم حلقة القرآن ومستحقاتها'
export const GUIDES_DESCRIPTION =
  'أدلة عملية لمعلمي القرآن: كيف تنظّم مستحقات الحلقة، تكتب تذكير دفع مهذباً لولي الأمر، وتستورد طلابك من جهات اتصال هاتفك خطوة بخطوة مع بدائل تناسب جهازك.'

export const PRIVACY_TITLE = 'سياسة الخصوصية | الحلقة'
export const PRIVACY_DESCRIPTION =
  'تعرّف على البيانات التي تجمعها منصة الحلقة لأكاديميات القرآن، وكيف تُستخدم وتُخزَّن لدى مزوّدي الخدمة، وحقوقك في الوصول إلى بياناتك وتصحيحها وطلب حذف حسابك.'

export const TERMS_TITLE = 'شروط الاستخدام | الحلقة'
export const TERMS_DESCRIPTION =
  'تعرّف على شروط استخدام منصة الحلقة لأكاديميات القرآن: الحساب، الاستخدام المقبول، مسؤولية المعلم عن بيانات الطلاب والمدفوعات، وإنهاء الحساب وتغييرات الشروط.'

export const OG_IMAGE_PATH = '/og-image.png'
export const OG_IMAGE_WIDTH = 1200
export const OG_IMAGE_HEIGHT = 630
export const OG_IMAGE_ALT =
  'الحلقة: كل معلم قرآن يستحق أدوات تليق برسالته'
export const OG_IMAGE = {
  url: OG_IMAGE_PATH,
  width: OG_IMAGE_WIDTH,
  height: OG_IMAGE_HEIGHT,
  alt: OG_IMAGE_ALT,
} as const

export const DEFAULT_KEYWORDS = [
  'الحلقة',
  'أكاديميات القرآن',
  'حلقات القرآن',
  'متابعة المستحقات',
  'مدفوعات الطلاب',
  'رابط دفع',
  'تذكيرات تلقائية',
  'إدارة الطلاب',
]

/** Public, indexable pages listed in the XML sitemap. */
export const SITEMAP_PAGES = [
  { path: '/', changeFrequency: 'weekly', priority: 1 },
  { path: '/features', changeFrequency: 'monthly', priority: 0.8 },
  { path: '/try', changeFrequency: 'monthly', priority: 0.8 },
  { path: '/faq', changeFrequency: 'monthly', priority: 0.7 },
  { path: '/guides', changeFrequency: 'monthly', priority: 0.7 },
  ...GUIDES.map((guide) => ({
    path: guidePath(guide.slug),
    changeFrequency: 'monthly' as const,
    priority: 0.6,
  })),
  { path: '/about', changeFrequency: 'yearly', priority: 0.4 },
  { path: '/contact', changeFrequency: 'yearly', priority: 0.3 },
  { path: '/privacy', changeFrequency: 'yearly', priority: 0.2 },
  { path: '/terms', changeFrequency: 'yearly', priority: 0.2 },
] as const

export function canonicalUrl(path = '/'): string {
  const withLeadingSlash = path.startsWith('/') ? path : `/${path}`
  const normalized =
    withLeadingSlash === '/' ? '' : withLeadingSlash.replace(/\/+$/, '')
  return `${SITE_URL}${normalized}`
}

type PageMetadataInput = {
  title: string
  description: string
  path: string
  /** Public marketing pages are indexable; utility/private pages use false. */
  index?: boolean
  imageAlt?: string
  keywords?: string[]
}

/**
 * One source of truth for page metadata: absolute title, description, canonical
 * URL, robots policy, and social cards. Noindex pages still get unique titles
 * and descriptions so browser tabs and internal links remain clear.
 */
export function pageMetadata({
  title,
  description,
  path,
  index = true,
  imageAlt,
  keywords,
}: PageMetadataInput): Metadata {
  const url = canonicalUrl(path)
  const image = { ...OG_IMAGE, alt: imageAlt ?? OG_IMAGE_ALT }

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    robots: { index, follow: true },
    keywords,
    openGraph: {
      type: 'website',
      locale: 'ar_EG',
      url,
      siteName: SITE_NAME,
      title,
      description,
      images: [image],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [image],
    },
  }
}
