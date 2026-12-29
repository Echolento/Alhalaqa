import { describe, it, expect } from 'vitest'
import { render } from '@testing-library/react'
import robots from '@/app/robots'
import sitemap from '@/app/sitemap'
import { metadata as installMetadata } from '@/app/install/page'
import { metadata as loginLayoutMetadata } from '@/app/auth/login/layout'
import { metadata as welcomeLayoutMetadata } from '@/app/welcome/layout'
import { JsonLd } from '@/components/seo/json-ld'
import { FAQ_ITEMS, homeFaqItems } from '@/lib/faq'
import { GUIDES, guideBySlug } from '@/lib/guides'
import {
  ABOUT_DESCRIPTION,
  ABOUT_TITLE,
  CONTACT_EMAIL,
  CONTACT_DESCRIPTION,
  CONTACT_TITLE,
  FEATURES_DESCRIPTION,
  FEATURES_TITLE,
  FAQ_DESCRIPTION,
  FAQ_TITLE,
  GUIDES_DESCRIPTION,
  GUIDES_TITLE,
  HOME_DESCRIPTION,
  HOME_TITLE,
  PRIVACY_DESCRIPTION,
  SITE_NAME,
  SITE_NAME_AR,
  SITE_URL,
  TERMS_DESCRIPTION,
  TRY_DESCRIPTION,
  TRY_TITLE,
  canonicalUrl,
  normalizeSiteUrl,
  pageMetadata,
} from '@/lib/seo'
import {
  articleSchema,
  breadcrumbSchema,
  faqPageSchema,
  homePageGraph,
  organizationSchema,
  siteGraph,
  softwareApplicationSchema,
  webPageSchema,
} from '@/lib/structured-data'

describe('SEO foundation', () => {
  it('publishes robots.txt rules and the sitemap URL', () => {
    const result = robots() as any
    expect(result.sitemap).toBe(`${SITE_URL}/sitemap.xml`)
    expect(result.host).toBe(SITE_URL)
    expect(result.rules.userAgent).toBe('*')
    expect(result.rules.allow).toBe('/')
    expect(result.rules.disallow).toEqual(['/api/'])
  })

  it('does not disallow routes that rely on a noindex meta tag', () => {
    const result = robots() as any
    for (const noindexPath of ['/dashboard', '/welcome', '/pay', '/claim', '/install']) {
      expect(
        (result.rules.disallow as string[]).some(
          (rule) => noindexPath === rule || noindexPath.startsWith(`${rule}/`),
        ),
      ).toBe(false)
    }
  })

  it('lists only public, indexable pages in the sitemap', () => {
    const entries = sitemap() as Array<{
      url: string
      changeFrequency?: string
      priority?: number
    }>
    expect(entries.map((entry) => entry.url)).toEqual([
      canonicalUrl('/'),
      canonicalUrl('/features'),
      canonicalUrl('/try'),
      canonicalUrl('/faq'),
      canonicalUrl('/guides'),
      canonicalUrl('/guides/tuition-tracking'),
      canonicalUrl('/guides/payment-reminders'),
      canonicalUrl('/guides/import-contacts'),
      canonicalUrl('/about'),
      canonicalUrl('/contact'),
      canonicalUrl('/privacy'),
      canonicalUrl('/terms'),
    ])
    for (const privatePath of ['/pay', '/claim', '/auth/login', '/install', '/dashboard']) {
      expect(entries.some((entry) => entry.url === canonicalUrl(privatePath))).toBe(false)
    }
    expect(entries.every((entry) => entry.changeFrequency && typeof entry.priority === 'number')).toBe(true)
  })

  it('normalizes the bare production domain to the www canonical host', () => {
    expect(normalizeSiteUrl(undefined)).toBe('https://www.alhalaqa.com')
    expect(normalizeSiteUrl('')).toBe('https://www.alhalaqa.com')
    expect(normalizeSiteUrl('https://alhalaqa.com/')).toBe('https://www.alhalaqa.com')
    expect(normalizeSiteUrl('https://www.alhalaqa.com/')).toBe('https://www.alhalaqa.com')
    expect(normalizeSiteUrl('http://localhost:3000')).toBe('http://localhost:3000')
    expect(normalizeSiteUrl('not a url')).toBe('https://www.alhalaqa.com')
  })

  it('builds one canonical URL shape from with or without a leading slash', () => {
    expect(canonicalUrl()).toBe(SITE_URL)
    expect(canonicalUrl('/')).toBe(SITE_URL)
    expect(canonicalUrl('try/')).toBe(`${SITE_URL}/try`)
    expect(canonicalUrl('/privacy')).toBe(`${SITE_URL}/privacy`)
  })

  it('builds full social and canonical metadata for an indexable page', () => {
    const meta = pageMetadata({
      title: HOME_TITLE,
      description: HOME_DESCRIPTION,
      path: '/',
      keywords: ['الحلقة'],
    }) as any

    expect(meta.title).toEqual({ absolute: HOME_TITLE })
    expect(meta.description).toBe(HOME_DESCRIPTION)
    expect(meta.alternates.canonical).toBe(SITE_URL)
    expect(meta.robots).toEqual({ index: true, follow: true })
    expect(meta.keywords).toEqual(['الحلقة'])
    expect(meta.openGraph).toMatchObject({
      type: 'website',
      locale: 'ar_EG',
      url: SITE_URL,
      siteName: SITE_NAME,
      title: HOME_TITLE,
      description: HOME_DESCRIPTION,
    })
    expect(meta.openGraph.images[0]).toMatchObject({
      url: '/og-image.png',
      width: 1200,
      height: 630,
    })
    expect(meta.openGraph.images[0].alt).toContain('الحلقة')
    expect(meta.twitter).toMatchObject({
      card: 'summary_large_image',
      title: HOME_TITLE,
      description: HOME_DESCRIPTION,
    })
    expect(meta.twitter.images[0].url).toBe('/og-image.png')
  })

  it('keeps utility pages noindex while giving them unique titles and canonicals', () => {
    const meta = pageMetadata({
      title: 'تسجيل الدخول | الحلقة',
      description: 'وصف تجريبي لصفحة الدخول.',
      path: '/auth/login',
      index: false,
    }) as any
    expect(meta.robots).toEqual({ index: false, follow: true })
    expect(meta.title.absolute).toBe('تسجيل الدخول | الحلقة')
    expect(meta.alternates.canonical).toBe(`${SITE_URL}/auth/login`)
  })

  it('marks the client login route layout noindex', () => {
    const meta = loginLayoutMetadata as any
    expect(meta.title.absolute).toBe('تسجيل الدخول | الحلقة')
    expect(meta.robots).toEqual({ index: false, follow: true })
    expect(meta.alternates.canonical).toBe(`${SITE_URL}/auth/login`)
  })

  it('keeps the brand suffix on the install utility page title', () => {
    const meta = installMetadata as any
    expect(meta.title.absolute).toBe('تثبيت الحلقة من Chrome | الحلقة')
    expect(meta.robots).toEqual({ index: false, follow: true })
  })

  it('marks onboarding routes noindex so blocked URLs cannot surface with homepage metadata', () => {
    const meta = welcomeLayoutMetadata as any
    expect(meta.title.absolute).toBe('إعداد الحلقة | الحلقة')
    expect(meta.robots).toEqual({ index: false, follow: true })
  })

  it('keeps primary page titles and descriptions in the target ranges', () => {
    expect(HOME_TITLE.length).toBeGreaterThanOrEqual(50)
    expect(HOME_TITLE.length).toBeLessThanOrEqual(60)
    expect(HOME_DESCRIPTION.length).toBeGreaterThanOrEqual(150)
    expect(HOME_DESCRIPTION.length).toBeLessThanOrEqual(160)

    expect(TRY_TITLE.length).toBeGreaterThanOrEqual(50)
    expect(TRY_TITLE.length).toBeLessThanOrEqual(60)
    expect(TRY_DESCRIPTION.length).toBeGreaterThanOrEqual(150)
    expect(TRY_DESCRIPTION.length).toBeLessThanOrEqual(160)

    for (const legalDescription of [PRIVACY_DESCRIPTION, TERMS_DESCRIPTION]) {
      expect(legalDescription.length).toBeGreaterThanOrEqual(150)
      expect(legalDescription.length).toBeLessThanOrEqual(160)
    }
  })
})

describe('JSON-LD structured data', () => {
  it('describes the organization and website as a connected graph', () => {
    const graph = siteGraph()['@graph'] as any[]
    const org = graph.find((node) => node['@type'] === 'Organization')
    const site = graph.find((node) => node['@type'] === 'WebSite')

    expect(org.name).toBe(SITE_NAME)
    expect(org.alternateName).toBe(SITE_NAME_AR)
    expect(org.logo).toBe(`${SITE_URL}/icon-512.png`)
    expect(org.email).toBe(CONTACT_EMAIL)
    expect(site.publisher).toEqual({ '@id': org['@id'] })
    expect(site.inLanguage).toBe('ar')
    expect(org).not.toHaveProperty('sameAs')
  })

  it('describes the app using only facts that are visible publicly', () => {
    const app = softwareApplicationSchema() as any
    expect(app['@type']).toBe('SoftwareApplication')
    expect(app.operatingSystem).toBe('Web')
    expect(app.featureList).toContain('رابط دفع لكل ولي أمر مع رفع الإيصال')
    expect(app.featureList).toContain('تذكيرات تلقائية من يوم الاستحقاق وتذكير يدوي عبر واتساب')
    // No invented ratings, review counts, or prices.
    expect(app).not.toHaveProperty('offers')
    expect(app).not.toHaveProperty('aggregateRating')
    expect(app).not.toHaveProperty('review')
  })

  it('connects the homepage WebPage to the SoftwareApplication', () => {
    const graph = homePageGraph()['@graph'] as any[]
    const app = graph.find((node) => node['@type'] === 'SoftwareApplication')
    const page = graph.find((node) => node['@type'] === 'WebPage')

    expect(app['@id']).toBe(`${SITE_URL}/#app`)
    expect(page.about).toEqual({ '@id': app['@id'] })
    expect(page.isPartOf).toEqual({ '@id': `${SITE_URL}/#website` })
    expect(page.url).toBe(SITE_URL)
  })

  it('builds a canonical WebPage schema for the demo page', () => {
    const page = webPageSchema({
      path: '/try',
      name: TRY_TITLE,
      description: TRY_DESCRIPTION,
    }) as any
    expect(page['@type']).toBe('WebPage')
    expect(page.url).toBe(canonicalUrl('/try'))
    expect(page['@id']).toBe(`${canonicalUrl('/try')}#webpage`)
    expect(page.inLanguage).toBe('ar')
    expect(organizationSchema().contactPoint.email).toBe(CONTACT_EMAIL)
  })

  it('escapes script-breaking characters in the rendered JSON-LD', () => {
    const payload = { name: '</script><script>alert(1)</script>' }
    const { container } = render(<JsonLd data={payload} />)
    const script = container.querySelector('script[type="application/ld+json"]')
    expect(script).not.toBeNull()
    expect(script!.innerHTML).toContain('\\u003c/script>')
    expect(script!.innerHTML).not.toContain('</script>')
    expect(JSON.parse(script!.innerHTML)).toEqual(payload)
  })
})

describe('Phase 1 content SEO', () => {
  it('keeps every new page title and description in the target ranges', () => {
    const pages = [
      { name: 'features', title: FEATURES_TITLE, description: FEATURES_DESCRIPTION },
      { name: 'faq', title: FAQ_TITLE, description: FAQ_DESCRIPTION },
      { name: 'about', title: ABOUT_TITLE, description: ABOUT_DESCRIPTION },
      { name: 'contact', title: CONTACT_TITLE, description: CONTACT_DESCRIPTION },
      { name: 'guides', title: GUIDES_TITLE, description: GUIDES_DESCRIPTION },
      ...GUIDES.map((guide) => ({
        name: guide.slug,
        title: guide.title,
        description: guide.description,
      })),
    ]

    for (const page of pages) {
      expect(page.title.length, `${page.name} title`).toBeGreaterThanOrEqual(50)
      expect(page.title.length, `${page.name} title`).toBeLessThanOrEqual(60)
      expect(page.description.length, `${page.name} description`).toBeGreaterThanOrEqual(150)
      expect(page.description.length, `${page.name} description`).toBeLessThanOrEqual(160)
    }
  })

  it('builds FAQPage schema from exactly the visible questions and answers', () => {
    const schema = faqPageSchema(FAQ_ITEMS) as any
    expect(schema['@type']).toBe('FAQPage')
    expect(schema.url).toBe(canonicalUrl('/faq'))
    expect(schema.mainEntity).toHaveLength(FAQ_ITEMS.length)
    expect(
      schema.mainEntity.every(
        (entry: any, index: number) =>
          entry['@type'] === 'Question' &&
          entry.name === FAQ_ITEMS[index].question &&
          entry.acceptedAnswer['@type'] === 'Answer' &&
          entry.acceptedAnswer.text === FAQ_ITEMS[index].answer
      )
    ).toBe(true)
    expect(homeFaqItems()).toHaveLength(3)
    expect(new Set(FAQ_ITEMS.map((item) => item.id)).size).toBe(FAQ_ITEMS.length)
  })

  it('builds ordered breadcrumbs that mirror the visible trail', () => {
    const schema = breadcrumbSchema([
      { name: 'الرئيسية', path: '/' },
      { name: 'دليل المعلم', path: '/guides' },
      { name: 'دليل تجريبي', path: '/guides/tuition-tracking' },
    ]) as any
    expect(schema['@type']).toBe('BreadcrumbList')
    expect(schema.itemListElement.map((item: any) => item.position)).toEqual([1, 2, 3])
    expect(schema.itemListElement[0].item).toBe(canonicalUrl('/'))
    expect(schema.itemListElement[2].item).toBe(canonicalUrl('/guides/tuition-tracking'))
  })

  it('builds Article schema with real dates and the organization as author', () => {
    const guide = guideBySlug('tuition-tracking')
    const article = articleSchema({
      slug: guide.slug,
      headline: guide.heading,
      description: guide.description,
      publishedAt: guide.publishedAt,
      updatedAt: guide.updatedAt,
    }) as any
    expect(article['@type']).toBe('Article')
    expect(article.headline).toBe(guide.heading)
    expect(article.datePublished).toBe('2026-12-29')
    expect(article.author).toEqual({ '@id': `${SITE_URL}/#organization` })
    expect(article.mainEntityOfPage).toEqual({
      '@id': `${canonicalUrl('/guides/tuition-tracking')}#webpage`,
    })
    expect(article).not.toHaveProperty('offers')
  })
})
