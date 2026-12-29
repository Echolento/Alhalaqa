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
      'استيراد الطلاب من جهات الاتصال',
      'رابط دفع لكل ولي أمر مع رفع الإيصال',
      'تذكيرات تلقائية قبل الموعد وبعده',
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
