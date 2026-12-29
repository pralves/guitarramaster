import type { MetadataRoute } from 'next';
import { indexavel, siteUrl } from '@/lib/config';
export const dynamic = 'force-dynamic';
export default function robots(): MetadataRoute.Robots {
  return indexavel() ? { rules: { userAgent: '*', allow: '/', disallow: ['/conta', '/painel', '/aprender', '/api'] }, sitemap: `${siteUrl()}/sitemap.xml` } : { rules: { userAgent: '*', disallow: '/' } };
}
