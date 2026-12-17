import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { profileHasProPlan, publishedProfile } from '@/lib/data';
import { avatarUrl, handleSchema, isBlockActive, linkUrl, profileIdentityUrls, profileSearchPreview } from '@/lib/profile';
import { headers } from 'next/headers';
import { ViewTracker } from './ViewTracker';
import { PublicProfileContent } from './PublicProfileContent';
import { siteName, siteUrl } from '@/lib/site';

export const dynamic = 'force-dynamic';
type Context = { params: Promise<{ handle: string }> };

export async function generateMetadata({ params }: Context): Promise<Metadata> {
  const { handle } = await params;
  if (!handleSchema.safeParse(handle).success) return {};
  const draft = await publishedProfile(handle);
  if (!draft) return {};
  const { title, description } = profileSearchPreview(draft);
  const site = siteUrl();
  const url = new URL('/u/' + handle, site).href;
  const cover = draft.avatar ?? draft.shareImage ?? draft.banner;
  const images = cover ? [{ url: new URL(avatarUrl(cover, handle), site).href, alt: `${draft.name} on ${siteName}` }] : undefined;
  return {
    title: { absolute: title }, description,
    alternates: { canonical: url },
    robots: draft.noIndex ? { index: false, follow: true, googleBot: { index: false, follow: true } }
      : { index: true, follow: true },
    openGraph: { type: 'profile', siteName, title, description, url, images },
    twitter: { card: !draft.avatar && (draft.shareImage || draft.banner) && images ? 'summary_large_image' : 'summary', title, description, images },
  };
}

export default async function PublicPage({ params }: Context) {
  const { handle } = await params;
  if (!handleSchema.safeParse(handle).success) notFound();
  const draft = await publishedProfile(handle);
  if (!draft) notFound();
  const hideBranding = draft.hideBranding && await profileHasProPlan(handle);
  const requestHeaders = await headers();
  const canonical = new URL('/u/' + handle, process.env.NEXT_PUBLIC_SITE_URL || 'http://' + (requestHeaders.get('host') || 'localhost:3000')).href;
  const image = draft.avatar ? new URL(avatarUrl(draft.avatar, handle), canonical).href : undefined;
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    url: canonical,
    name: `${draft.name} — ${siteName}`,
    description: draft.searchDescription?.trim() || draft.bio,
    mainEntity: {
      '@type': 'Person',
      '@id': canonical + '#person',
      name: draft.name,
      description: draft.bio || undefined,
      url: canonical,
      image,
      sameAs: profileIdentityUrls(draft),
    },
    hasPart: draft.links.filter(link => isBlockActive(link) && (link.kind === 'project' || link.kind === 'service'))
      .map(link => ({ '@type': link.kind === 'service' ? 'Service' : 'CreativeWork', name: link.title,
        description: link.description || undefined, url: linkUrl.safeParse(link.url).success ? link.url : undefined })),
  };
  return <main className="public-shell"><script type="application/ld+json"
    dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }} />
    <PublicProfileContent draft={draft} handle={handle} canonical={canonical} hideBranding={hideBranding} /><ViewTracker handle={handle} /></main>;
}
