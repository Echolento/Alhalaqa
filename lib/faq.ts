export type FaqItem = {
  id: string
  question: string
  /** Direct answer written for both readers and answer engines (roughly 40-55 words). */
  answer: string
}

/**
 * Visible FAQ content and the single source for FAQPage structured data.
 * Every claim here is verified against the product code; update both together.
 * Ordered by the three visible FAQ categories so schema and page agree.
 */
export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'what-is-alhalaqa',
    question: 'ما هي منصة الحلقة؟',
    answer:
      'الحلقة منصة عربية لأكاديميات وحلقات القرآن الكريم لمتابعة الطلاب والمستحقات المالية. تجمع أسماء الطلاب وقيمة الاشتراك ومواعيد الاستحقاق وحالة الدفع في مكان واحد، وتمنح كل ولي أمر رابط دفع ليرفع إيصال التحويل، بدلاً من متابعة المدفوعات يدوياً عبر واتساب والدفاتر.',
  },
  {
    id: 'who-is-it-for',
    question: 'لمن تناسب الحلقة؟',
    answer:
      'تناسب الحلقة أكاديميات وحلقات القرآن الكريم والمراكز التعليمية التي تتابع رسوم عدد من الطلاب بالجنيه المصري. تفيد أيضاً من يريد التخلص من متابعة المدفوعات عبر الرسائل المتفرقة والدفاتر الورقية، ويحتاج صورة واضحة لمن دفع ومن تأخر.',
  },
  {
    id: 'try-before-signup',
    question: 'كيف أجرب الحلقة قبل إنشاء حساب؟',
    answer:
      'افتح صفحة «جرّب الحلقة بحلقتك» من الصفحة الرئيسية. حدد جدول الدفع وقيمة الاشتراك، ثم أضف طلابك وشاهد حالة الدفع مباشرة. التجربة تعمل بدون تسجيل، وتبقى بياناتها على جهازك مدة ١٤ يوماً، ويمكنك نقلها إلى حسابك عند الإنشاء.',
  },
  {
    id: 'pricing',
    question: 'كم تكلفة حساب الأكاديمية؟',
    answer:
      'تجربة الحلقة متاحة بدون تسجيل، تقدر تضيف طلابك وتشاهد حالة الدفع قبل أي التزام. حساب الأكاديمية أو الحلقة يتم الاتفاق على تفاصيله بعد التواصل معنا، حسب حجم العمل وعدد الطلاب.',
  },
  {
    id: 'add-students',
    question: 'كيف أضيف طلابي إلى الحلقة؟',
    answer:
      'أضف كل طالب بالاسم، ورقم واتساب ولي الأمر إن أردت، ثم عدّل قيمة اشتراكه وجدولته وتاريخ استحقاقه من ملفه. على أندرويد يمكنك استيراد مجموعة من جهات اتصال الهاتف عبر Chrome أو التطبيق المثبت، وفي التجربة يمكنك لصق قائمة أسماء مرة واحدة.',
  },
  {
    id: 'how-parents-pay',
    question: 'كيف يدفع ولي الأمر اشتراك الطالب؟',
    answer:
      'بعد ربط ولي الأمر بالطالب، يفتح صفحة الدفع من هاتفه ويرى المبلغ المستحق والفترة. يدفع عبر رابط إنستاباي أو اسم الحساب الذي يضيفه المعلم في الإعدادات، ثم يرفع صورة إيصال التحويل من الصفحة نفسها لتصل إلى المعلم للمراجعة.',
  },
  {
    id: 'receipt-review',
    question: 'ماذا يحدث بعد رفع ولي الأمر للإيصال؟',
    answer:
      'يظهر الإيصال في قائمة «الإيصالات» لدى المعلم. عند الضغط على «تحقق» تُسجَّل الفترة مدفوعة ويصل إشعار لولي الأمر. وإذا كانت الصورة غير واضحة أو المبلغ غير مطابق، يرفض المعلم الإيصال مع كتابة السبب، فيصله الإشعار بالسبب وتبقى الفترة غير مدفوعة.',
  },
  {
    id: 'data-privacy',
    question: 'هل بيانات طلابي ومدفوعاتهم آمنة؟',
    answer:
      'بيانات الحلقة مستضافة لدى Supabase في الاتحاد الأوروبي مع تشفير أثناء النقل والتخزين. لا تظهر بيانات طلابك ومدفوعاتك لمعلم آخر، ولا يطّلع عليها أحد إلا عند الحاجة للدعم الفني، ولا نبيع البيانات أو نشاركها لأغراض تسويقية. يمكنك طلب حذف حسابك في أي وقت.',
  },
  {
    id: 'automatic-reminders',
    question: 'متى ترسل التذكيرات التلقائية؟',
    answer:
      'تبدأ التذكيرات التلقائية لولي الأمر من يوم استحقاق الدفعة وتتكرر يومياً حتى الدفع أو رفع إيصال قيد المراجعة. إذا بلغ التأخير ثلاثة أيام يصل إشعار للمعلم، ويحصل المعلم أيضاً على ملخص بالبريد الإلكتروني عند وجود متأخرات، وإشعار يومي في التطبيق للمتأخرين والإيصالات المعلقة والطلاب غير المرتبطين.',
  },
  {
    id: 'whatsapp-reminder',
    question: 'هل يمكنني تذكير ولي الأمر عبر واتساب؟',
    answer:
      'نعم. زر «تذكير» يرسل إشعاراً لولي الأمر إذا كان قد فعّل إشعارات التطبيق. وإذا لم يفعّلها أو فضّلت التواصل المباشر، يمكنك مشاركة رسالة تذكير جاهزة عبر واتساب تتضمن اسم الطالب وتفاصيل المستحق ورابط المتابعة والدفع.',
  },
  {
    id: 'notifications',
    question: 'كيف تصل الإشعارات إلى أولياء الأمور؟',
    answer:
      'تصل الإشعارات عبر التطبيق المثبت على الهاتف. على أندرويد يحتاج ولي الأمر إلى تثبيت الحلقة من Chrome، وعلى الآيفون إلى إضافتها إلى الشاشة الرئيسية من Safari، ثم السماح بالإشعارات. بعد ذلك تصله تنبيهات الدفع والتذكيرات حتى لو كان المتصفح مغلقاً.',
  },
  {
    id: 'devices',
    question: 'هل تعمل الحلقة على الآيفون والأندرويد؟',
    answer:
      'تعمل الحلقة من متصفح الهاتف أو الحاسوب. على أندرويد يُفضّل تثبيتها من Chrome للحصول على إشعارات التطبيق واستيراد جهات الاتصال. وعلى الآيفون أضفها إلى الشاشة الرئيسية من Safari عبر زر المشاركة، وستصلك الإشعارات بعد السماح بها.',
  },
]

export type FaqCategory = {
  id: string
  title: string
  items: FaqItem[]
}

const FAQ_CATEGORY_DEFS = [
  {
    id: 'start',
    title: 'البداية والتجربة',
    ids: ['what-is-alhalaqa', 'who-is-it-for', 'try-before-signup', 'pricing'],
  },
  {
    id: 'students-payments',
    title: 'الطلاب والمدفوعات',
    ids: ['add-students', 'how-parents-pay', 'receipt-review', 'data-privacy'],
  },
  {
    id: 'reminders-devices',
    title: 'التذكيرات والأجهزة',
    ids: ['automatic-reminders', 'whatsapp-reminder', 'notifications', 'devices'],
  },
] as const

export const HOME_FAQ_IDS = ['try-before-signup', 'pricing', 'data-privacy'] as const

export function faqById(id: string): FaqItem {
  const item = FAQ_ITEMS.find((faq) => faq.id === id)
  if (!item) throw new Error(`Unknown FAQ id: ${id}`)
  return item
}

export function faqGroups(): FaqCategory[] {
  return FAQ_CATEGORY_DEFS.map((category) => ({
    id: category.id,
    title: category.title,
    items: category.ids.map((id) => faqById(id)),
  }))
}

export function homeFaqItems(): FaqItem[] {
  return HOME_FAQ_IDS.map((id) => faqById(id))
}
