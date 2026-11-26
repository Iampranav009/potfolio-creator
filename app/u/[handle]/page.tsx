import type { CSSProperties } from 'react';
import { notFound } from 'next/navigation';
import { publishedProfile } from '@/lib/data';
import { avatarUrl, handleSchema, profileAppearance } from '@/lib/profile';
import { linkIcon } from '@/lib/link-icons';
import { ArrowUpRight, Link2 } from 'lucide-react';
import Link from 'next/link';
import { headers } from 'next/headers';
import { ViewTracker } from './ViewTracker';
import { ShareMenu } from './ShareMenu';

export const dynamic = 'force-dynamic';
type Context = { params: Promise<{ handle: string }> };

export async function generateMetadata({ params }: Context) {
  const { handle } = await params;
  if (!handleSchema.safeParse(handle).success) return {};
  const draft = await publishedProfile(handle);
  return draft ? { title: draft.name + ' | Portfolio Link', description: draft.bio } : {};
}

export default async function PublicPage({ params }: Context) {
  const { handle } = await params;
  if (!handleSchema.safeParse(handle).success) notFound();
  const draft = await publishedProfile(handle);
  if (!draft) notFound();
  const requestHeaders = await headers();
  const canonical = new URL('/u/' + handle, process.env.NEXT_PUBLIC_SITE_URL || 'http://' + (requestHeaders.get('host') || 'localhost:3000')).href;
  const { initials, style } = profileAppearance(draft);
  const { 'font-family': fontFamily, ...variables } = style;
  return <main className="public-shell"><div style={{ ...variables, fontFamily } as CSSProperties} className={'profile public-profile' + (draft.header === 'hero' ? ' hero-profile' : '')}>
    <header className="public-profile-bar"><Link href="/" aria-label="Portfolio Link home" className="public-share-button"><Link2 size={19} /></Link>
      <ShareMenu title={draft.name} url={canonical} page socials={draft.socials} /></header>
    {draft.banner && <img className="profile-banner" src={avatarUrl(draft.banner, handle)} alt="" />}
    {draft.avatar ? <img className="profile-avatar" src={avatarUrl(draft.avatar, handle)} alt="" />
      : <div className="profile-avatar initials">{initials}</div>}
    <h1>{draft.name}</h1>
    {draft.bio && <p>{draft.bio}</p>}
    {draft.socials.length > 0 && <div className="profile-socials">{draft.socials.map((social, index) => <a key={index} href={social.url} rel="noopener noreferrer">{social.label}</a>)}</div>}
    <div className="profile-links">{draft.links.map(link => {
      const icon = link.icon && linkIcon(link.icon, link.iconColor);
      return <div key={link.id} className={'public-link-row profile-link' + (link.id === draft.featured ? ' featured' : '')}>
        <a href={'/api/visit/' + handle + '?link=' + link.id} className="public-link-target">
        {icon && <svg className="profile-link-icon" viewBox="0 0 24 24" aria-hidden="true"><path d={icon.path} fill={icon.fill} /></svg>}
        <span className="profile-link-title">{link.title}</span><ArrowUpRight className="profile-arrow" strokeWidth={1.8} aria-hidden="true" />
        </a><ShareMenu title={link.title} url={link.url} />
      </div>;
    })}</div>
    <footer className="public-profile-footer"><nav aria-label="Portfolio Link information">
      <Link href="/cookies">Cookie preferences</Link><Link href={'/u/' + handle + '/report'}>Report page</Link>
      <Link href="/privacy">Privacy</Link><Link href="/explore">Explore</Link>
      <Link href={'/u/' + handle + '/about'}>About this account</Link><Link href="/more">More from Portfolio</Link>
    </nav></footer>
  </div><ViewTracker handle={handle} /></main>;
}
