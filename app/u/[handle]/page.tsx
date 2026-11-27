import type { CSSProperties } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { profileHasProPlan, publishedProfile } from '@/lib/data';
import { availabilityLabels, avatarUrl, handleSchema, isBlockActive, linkUrl, profileAppearance, profileSearchPreview, videoPlayerUrl } from '@/lib/profile';
import { linkIcon } from '@/lib/link-icons';
import { ArrowUpRight, Link2 } from 'lucide-react';
import Link from 'next/link';
import { headers } from 'next/headers';
import { ViewTracker } from './ViewTracker';
import { ShareMenu } from './ShareMenu';

export const dynamic = 'force-dynamic';
type Context = { params: Promise<{ handle: string }> };

export async function generateMetadata({ params }: Context): Promise<Metadata> {
  const { handle } = await params;
  if (!handleSchema.safeParse(handle).success) return {};
  const draft = await publishedProfile(handle);
  if (!draft) return {};
  const { title, description } = profileSearchPreview(draft);
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  const url = site ? new URL('/u/' + handle, site).href : undefined;
  const cover = draft.shareImage ?? draft.banner ?? draft.avatar;
  const images = cover && site ? [new URL(avatarUrl(cover, handle), site).href] : undefined;
  return {
    title, description,
    robots: draft.noIndex ? { index: false, follow: true } : undefined,
    alternates: url ? { canonical: url } : undefined,
    openGraph: { type: 'website', title, description, url, images },
    twitter: { card: (draft.shareImage || draft.banner) && images ? 'summary_large_image' : 'summary', title, description, images },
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
  const { initials, style } = profileAppearance(draft);
  const { 'font-family': fontFamily, ...variables } = style;
  return <main className="public-shell"><div style={{ ...variables, fontFamily } as CSSProperties} className={'profile public-profile' + (draft.header === 'hero' ? ' hero-profile' : '')} data-content-layout={draft.contentLayout}>
    <header className={'public-profile-bar' + (hideBranding ? ' unbranded' : '')}>{!hideBranding && <Link href="/" aria-label="Portfolio Link home" className="public-share-button"><Link2 size={19} /></Link>}
      <ShareMenu title={draft.name} url={canonical} page qrPath={'/u/' + handle + '/qr'} socials={draft.socials} /></header>
    {draft.banner && <img className="profile-banner" src={avatarUrl(draft.banner, handle)} alt="" />}
    {draft.avatar ? <img className="profile-avatar" src={avatarUrl(draft.avatar, handle)} alt="" />
      : <div className="profile-avatar initials">{initials}</div>}
    <h1>{draft.name}</h1>
    {draft.availability && <span className="profile-availability">{availabilityLabels[draft.availability]}</span>}
    {draft.bio && <p>{draft.bio}</p>}
    {draft.socials.length > 0 && <div className="profile-socials">{draft.socials.map((social, index) => <a key={index} href={social.url} rel="noopener noreferrer">{social.label}</a>)}</div>}
    <div className="profile-links">{draft.links.filter(link => isBlockActive(link)).map(link => {
      if (link.kind === 'heading') return <h2 key={link.id} className="profile-section-heading">{link.title}</h2>;
      if (link.kind === 'text') return <section key={link.id} className="profile-content-block"><h2>{link.title}</h2><p>{link.description}</p></section>;
      if (link.kind === 'testimonial') return <figure key={link.id} className="profile-content-block profile-testimonial">
        <blockquote>{link.description}</blockquote>
        <figcaption>{link.title}{linkUrl.safeParse(link.url).success && <> · <a href={link.url} rel="ugc noreferrer">Original source</a></>}</figcaption>
      </figure>;
      if (link.kind === 'video') {
        const player = videoPlayerUrl(link.url);
        return player && <section key={link.id} className="profile-content-block"><h2>{link.title}</h2><iframe className="profile-video" src={player} title={link.title} loading="lazy" allowFullScreen /></section>;
      }
      if (link.kind === 'image') return <figure key={link.id} className="profile-content-block">{link.image && <img src={avatarUrl(link.image, handle)} alt={link.imageAlt ?? ''} loading="lazy" />}<figcaption>{link.title}</figcaption></figure>;
      const icon = link.icon && linkIcon(link.icon, link.iconColor);
      const visitPath = '/api/visit/' + handle + '?link=' + link.id;
      return <div key={link.id} className={'public-link-row profile-link' + (link.id === draft.featured ? ' featured' : '')}>
        <a href={visitPath} className="public-link-target">
        {icon && <svg className="profile-link-icon" viewBox="0 0 24 24" aria-hidden="true"><path d={icon.path} fill={icon.fill} /></svg>}
        <span className="profile-link-title">{link.image && <img className="profile-thumbnail" src={avatarUrl(link.image, handle)} alt={link.imageAlt ?? ''} loading="lazy" />}{link.title}{(link.kind === 'project' || link.kind === 'service') && link.description && <small className="profile-project-description">{link.description}</small>}{link.kind === 'service' && link.priceLabel && <small className="profile-project-description">{link.priceLabel}</small>}</span><ArrowUpRight className="profile-arrow" strokeWidth={1.8} aria-hidden="true" />
        </a><ShareMenu title={link.title} url={link.resumeFile ? new URL(visitPath, canonical).href : link.url} />
      </div>;
    })}</div>
    {draft.enquiriesEnabled && <p><Link className="profile-link" href={'/u/' + handle + '/contact'}>Send an enquiry</Link></p>}
    {draft.subscribersEnabled && <p><Link className="profile-link" href={'/u/' + handle + '/subscribe'}>Sign up for email updates</Link></p>}
    <footer className="public-profile-footer"><nav aria-label="Portfolio Link information">
      <Link href="/cookies">Cookie preferences</Link><Link href={'/u/' + handle + '/report'}>Report page</Link>
      <Link href="/privacy">Privacy</Link>{!hideBranding && <Link href="/explore">Explore</Link>}
      <Link href={'/u/' + handle + '/about'}>About this account</Link>{!hideBranding && <Link href="/more">More from Portfolio</Link>}
    </nav>{!hideBranding && <p className="agency-credit"><span>Developed by</span><a className="agency-brand" href="https://sarvana-nine.vercel.app/" target="_blank" rel="noopener noreferrer" aria-label="Developed by Sarvana — visit Sarvana">
      <img src="https://sarvana-nine.vercel.app/Sarvana_Brand_Assets/01_Wordmark/sarvana-wordmark-white.svg" alt="Sarvana" />
    </a></p>}</footer>
  </div><ViewTracker handle={handle} /></main>;
}
