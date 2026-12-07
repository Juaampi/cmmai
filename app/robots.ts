import type { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || process.env.URL || 'http://localhost:3000'
  return { rules: { userAgent: '*', allow: '/', disallow: ['/campus', '/api/'] }, sitemap: `${siteUrl}/sitemap.xml` }
}
