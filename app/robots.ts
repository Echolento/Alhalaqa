import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/seo'

/**
 * Indexable crawl policy. Authenticated areas (/dashboard) and onboarding
 * (/welcome) stay crawlable so search engines can read their `noindex` meta
 * tags; anonymous visitors are still redirected to login by the proxy. Only API
 * routes are blocked outright.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/api/'],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  }
}
