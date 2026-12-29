import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/seo'

/**
 * Indexable crawl policy. Utility pages (/pay, /claim, /auth/*, /install) stay
 * crawlable so search engines can see their `noindex` meta tags, while private
 * authenticated areas and API routes are blocked outright.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/api/', '/dashboard', '/welcome'],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  }
}
