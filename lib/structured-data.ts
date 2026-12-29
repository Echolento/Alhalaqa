import {
  CONTACT_EMAIL,
  HOME_DESCRIPTION,
  HOME_TITLE,
  OG_IMAGE_ALT,
  OG_IMAGE_PATH,
  SITE_NAME,
  SITE_NAME_AR,
  SITE_URL,
  canonicalUrl,
} from '@/lib/seo'

const ORGANIZATION_ID = `${SITE_URL}/#organization`
const WEBSITE_ID = `${SITE_URL}/#website`
const APPLICATION_ID = `${SITE_URL}/#app`

const SCHEMA_CONTEXT = 'https://schema.org'

/** Facts visible across the public site: brand, canonical URL, logo, support email. */
export function organizationSchema() {
  return {
    '@type': 'Organization',
    '@id': ORGANIZATION_ID,
    name: SITE_NAME,
    alternateName: SITE_NAME_AR,
    url: canonicalUrl('/'),
    logo: `${SITE_URL}/icon-512.png`,
    email: CONTACT_EMAIL,
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer support',
      email: CONTACT_EMAIL,
      availableLanguage: ['ar'],
    },
    description: HOME_DESCRIPTION,
  }
}

export function websiteSchema() {
  return {
    '@type': 'WebSite',
    '@id': WEBSITE_ID,
    name: SITE_NAME,
    alternateName: SITE_NAME_AR,
    url: canonicalUrl('/'),
    inLanguage: 'ar',
    publisher: { '@id': ORGANIZATION_ID },
  }
}

/**
 * Root-layout entity graph. Kept on every page so WebPage and
 * SoftwareApplication references resolve to a named organization.
 */
export function siteGraph() {
  return {
    '@context': SCHEMA_CONTEXT,
    '@graph': [organizationSchema(), websiteSchema()],
  }
}

/** Product facts currently stated on the homepage; no invented pricing or ratings. */
export function softwareApplicationSchema() {
  return {
    '@type': 'SoftwareApplication',
    '@id': APPLICATION_ID,
    name: SITE_NAME,
    alternateName: SITE_NAME_AR,
    url: canonicalUrl('/'),
    description: HOME_DESCRIPTION,
    applicationCategory: 'EducationalApplication',
    operatingSystem: 'Web',
    inLanguage: 'ar',
    publisher: { '@id': ORGANIZATION_ID },
    image: `${SITE_URL}${OG_IMAGE_PATH}`,
    featureList: [
      'إدارة الطلاب والاشتراكات الأسبوعية والشهرية',
      'استيراد الطلاب من جهات الاتصال',
      'رابط دفع لكل ولي أمر مع رفع الإيصال',
      'مراجعة الإيصالات والتحقق منها',
      'تذكيرات تلقائية من يوم الاستحقاق وتذكير يدوي عبر واتساب',
      'متابعة المستحقات المالية وحالة الدفع',
    ],
  }
}

export function webPageSchema({
  path,
  name,
  description,
}: {
  path: string
  name: string
  description: string
}) {
  const url = canonicalUrl(path)
  return {
    '@context': SCHEMA_CONTEXT,
    '@type': 'WebPage',
    '@id': `${url}#webpage`,
    url,
    name,
    description,
    inLanguage: 'ar',
    isPartOf: { '@id': WEBSITE_ID },
    primaryImageOfPage: {
      '@type': 'ImageObject',
      url: `${SITE_URL}${OG_IMAGE_PATH}`,
      caption: OG_IMAGE_ALT,
    },
  }
}

/** Homepage graph: SoftwareApplication plus the WebPage that describes it. */
export function homePageGraph() {
  return {
    '@context': SCHEMA_CONTEXT,
    '@graph': [
      softwareApplicationSchema(),
      {
        ...webPageSchema({
          path: '/',
          name: HOME_TITLE,
          description: HOME_DESCRIPTION,
        }),
        about: { '@id': APPLICATION_ID },
      },
    ],
  }
}

export type Crumb = { name: string; path: string }

/** Breadcrumb trail that mirrors the visible breadcrumbs on the page. */
export function breadcrumbSchema(items: Crumb[]) {
  const lastPath = items[items.length - 1]?.path || '/'
  return {
    '@type': 'BreadcrumbList',
    '@id': `${canonicalUrl(lastPath)}#breadcrumb`,
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: canonicalUrl(item.path),
    })),
  }
}

/** FAQPage built only from questions and answers rendered on the page. */
export function faqPageSchema(
  items: Array<{ id: string; question: string; answer: string }>
) {
  const url = canonicalUrl('/faq')
  return {
    '@type': 'FAQPage',
    '@id': `${url}#faq`,
    url,
    name: 'الأسئلة الشائعة عن الحلقة',
    inLanguage: 'ar',
    isPartOf: { '@id': WEBSITE_ID },
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: { '@type': 'Answer', text: item.answer },
    })),
  }
}

export function articleSchema(params: {
  slug: string
  headline: string
  description: string
  publishedAt: string
  updatedAt: string
}) {
  const url = canonicalUrl(`/guides/${params.slug}`)
  return {
    '@type': 'Article',
    '@id': `${url}#article`,
    headline: params.headline,
    description: params.description,
    inLanguage: 'ar',
    datePublished: params.publishedAt,
    dateModified: params.updatedAt,
    author: { '@id': ORGANIZATION_ID },
    publisher: { '@id': ORGANIZATION_ID },
    mainEntityOfPage: { '@id': `${url}#webpage` },
    image: `${SITE_URL}${OG_IMAGE_PATH}`,
    isPartOf: { '@id': WEBSITE_ID },
  }
}

/** Wraps page-level schema nodes into one JSON-LD graph. */
export function schemaGraph(nodes: Array<Record<string, unknown>>) {
  return {
    '@context': SCHEMA_CONTEXT,
    '@graph': nodes,
  }
}
