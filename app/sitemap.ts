import type { MetadataRoute } from 'next'
import { SITEMAP_PAGES, canonicalUrl } from '@/lib/seo'

/** Only public, indexable pages. Utility, auth, and private routes stay out. */
export default function sitemap(): MetadataRoute.Sitemap {
  return SITEMAP_PAGES.map(({ path, changeFrequency, priority }) => ({
    url: canonicalUrl(path),
    changeFrequency,
    priority,
  }))
}
