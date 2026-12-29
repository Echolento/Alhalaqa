export type NavLink = {
  href: string
  label: string
}

/** Public marketing navigation shared by header, mobile nav bar, and footer. */
export const PRIMARY_NAV: NavLink[] = [
  { href: '/features', label: 'المميزات' },
  { href: '/guides', label: 'دليل المعلم' },
  { href: '/faq', label: 'الأسئلة الشائعة' },
  { href: '/about', label: 'عن الحلقة' },
  { href: '/contact', label: 'تواصل معنا' },
]

export const FOOTER_PRODUCT_LINKS: NavLink[] = [
  { href: '/features', label: 'المميزات' },
  { href: '/guides', label: 'دليل المعلم' },
  { href: '/faq', label: 'الأسئلة الشائعة' },
  { href: '/try', label: 'جرّب الحلقة بدون تسجيل' },
]

export const FOOTER_COMPANY_LINKS: NavLink[] = [
  { href: '/about', label: 'عن الحلقة' },
  { href: '/contact', label: 'تواصل معنا' },
  { href: '/privacy', label: 'سياسة الخصوصية' },
  { href: '/terms', label: 'شروط الاستخدام' },
]
