import type { MetadataRoute } from 'next';
import { publishedProfilesForSitemap } from '@/lib/data';
import { draftSchema } from '@/lib/profile';
import { siteUrl } from '@/lib/site';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const staticPages = [
    { path: '/', priority: 1, changeFrequency: 'weekly' as const },
    { path: '/about', priority: 0.7, changeFrequency: 'monthly' as const },
    { path: '/help', priority: 0.6, changeFrequency: 'monthly' as const },
    { path: '/explore', priority: 0.6, changeFrequency: 'weekly' as const },
    { path: '/privacy', priority: 0.2, changeFrequency: 'yearly' as const },
    { path: '/terms', priority: 0.2, changeFrequency: 'yearly' as const },
  ];
  const profiles = await publishedProfilesForSitemap();
  return [
    ...staticPages.map(page => ({
      url: new URL(page.path, base).href,
      changeFrequency: page.changeFrequency,
      priority: page.priority,
    })),
    ...profiles.flatMap(row => {
      const parsed = draftSchema.safeParse(row.document);
      if (!parsed.success || parsed.data.noIndex) return [];
      return [{
        url: new URL('/u/' + row.handle, base).href,
        lastModified: row.published_at ? new Date(row.published_at) : undefined,
        changeFrequency: 'weekly' as const,
        priority: 0.7,
      }];
    }),
  ];
}
