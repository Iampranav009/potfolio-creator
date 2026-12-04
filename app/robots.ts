import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/site';

export default function robots(): MetadataRoute.Robots {
  const base = siteUrl();
  return {
    rules: {
      userAgent: '*',
      allow: ['/', '/u/'],
      disallow: ['/api/', '/auth/', '/ops/', '/studio/'],
    },
    sitemap: new URL('/sitemap.xml', base).href,
    host: base.origin,
  };
}
