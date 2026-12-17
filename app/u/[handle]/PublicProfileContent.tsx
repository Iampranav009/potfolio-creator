import type { CSSProperties } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Link2 } from 'lucide-react';
import { availabilityLabels, avatarUrl, isBlockActive, linkUrl, profileAppearance, videoPlayerUrl, type Draft } from '@/lib/profile';
import { linkIcon } from '@/lib/link-icons';
import { Inquiry } from './Inquiry';
import { ShareMenu } from './ShareMenu';

export function PublicProfileContent({ draft, handle, canonical, hideBranding = false, sampleBanner }: {
  draft: Draft;
  handle: string;
  canonical: string;
  hideBranding?: boolean;
  sampleBanner?: string;
}) {
  const { initials, style } = profileAppearance(draft);
  const { 'font-family': fontFamily, ...variables } = style;
  const banner = sampleBanner ?? avatarUrl(draft.banner ?? null, handle);
  return <div style={{ ...variables, fontFamily } as CSSProperties} className={'profile public-profile' + (draft.header === 'hero' ? ' hero-profile' : '')} data-content-layout={draft.contentLayout}>
    <header className={'public-profile-bar' + (hideBranding ? ' unbranded' : '')}>{!hideBranding && <Link href="/" aria-label="Foliolynk home" className="public-share-button"><Link2 size={19} /></Link>}
      <ShareMenu title={draft.name} url={canonical} page qrPath={sampleBanner ? undefined : '/u/' + handle + '/qr'} socials={draft.socials} /></header>
    {banner && <img className="profile-banner" src={banner} alt="" />}
    {draft.avatar ? <img className="profile-avatar" src={avatarUrl(draft.avatar, handle)} alt="" />
      : <div className="profile-avatar initials">{initials}</div>}
    <h1>{draft.name}</h1>
    {draft.availability && <span className="profile-availability">{availabilityLabels[draft.availability]}</span>}
    {draft.bio && <p>{draft.bio}</p>}
    {draft.socials.length > 0 && <div className="profile-socials">{draft.socials.map((social, index) => <a key={index} href={social.url} rel="me noopener noreferrer">{social.image && <img className="profile-social-image" src={avatarUrl(social.image, handle)} alt="" loading="lazy" />}{social.label}</a>)}</div>}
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
      const contactPath = '/u/' + handle + '/contact-card/' + link.id;
      const visitPath = link.kind === 'contact' ? (sampleBanner ? undefined : contactPath) : sampleBanner ? link.url : '/api/visit/' + handle + '?link=' + link.id;
      return <div key={link.id} className={'public-link-row profile-link' + (link.id === draft.featured ? ' featured' : '')}>
        <a href={visitPath} className="public-link-target">
        {icon && <svg className="profile-link-icon" viewBox="0 0 24 24" aria-hidden="true"><path d={icon.path} fill={icon.fill} /></svg>}
        <span className="profile-link-title">{link.image && <img className="profile-thumbnail" src={avatarUrl(link.image, handle)} alt={link.imageAlt ?? ''} loading="lazy" />}{link.title}{(link.kind === 'project' || link.kind === 'service') && link.description && <small className="profile-project-description">{link.description}</small>}{link.kind === 'service' && link.priceLabel && <small className="profile-project-description">{link.priceLabel}</small>}</span><ArrowUpRight className="profile-arrow" strokeWidth={1.8} aria-hidden="true" />
        </a><ShareMenu title={link.title} url={link.kind === 'contact' ? new URL(contactPath, canonical).href : link.resumeFile ? new URL(visitPath!, canonical).href : link.url} />
      </div>;
    })}</div>
    {draft.enquiriesEnabled && <Inquiry profile={draft} handle={handle} demo={!!sampleBanner} />}
    {draft.subscribersEnabled && <p><Link className="profile-link" href={'/u/' + handle + '/subscribe'}>Sign up for email updates</Link></p>}
    <footer className="public-profile-footer"><nav aria-label="Foliolynk information">
      <Link href="/cookies">Cookie preferences</Link>{!sampleBanner && <Link href={'/u/' + handle + '/report'}>Report page</Link>}
      <Link href="/privacy">Privacy</Link>{!hideBranding && <Link href="/explore">Explore</Link>}
      {!sampleBanner && <Link href={'/u/' + handle + '/about'}>About this account</Link>}{!hideBranding && <Link href="/more">More from Foliolynk</Link>}
    </nav>{!hideBranding && <p className="agency-credit"><span>Developed by</span><a className="agency-brand" href="https://sarvana-nine.vercel.app/" target="_blank" rel="noopener noreferrer" aria-label="Developed by Sarvana — visit Sarvana">
      <img src="https://sarvana-nine.vercel.app/Sarvana_Brand_Assets/01_Wordmark/sarvana-wordmark-white.svg" alt="Sarvana" />
    </a></p>}</footer>
  </div>;
}
