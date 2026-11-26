import type { CSSProperties } from 'react';
import { notFound } from 'next/navigation';
import { publishedProfile } from '@/lib/data';
import { avatarUrl, handleSchema, profileAppearance } from '@/lib/profile';
import { ViewTracker } from './ViewTracker';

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
  const { initials, style } = profileAppearance(draft);
  const { 'font-family': fontFamily, ...variables } = style;
  return <main className="public-shell"><div style={{ ...variables, fontFamily } as CSSProperties} className={'profile public-profile' + (draft.header === 'hero' ? ' hero-profile' : '')}>
    {draft.avatar ? <img className="profile-avatar" src={avatarUrl(draft.avatar, handle)} alt="" />
      : <div className="profile-avatar initials">{initials}</div>}
    <h1>{draft.name}</h1>
    {draft.bio && <p>{draft.bio}</p>}
    {draft.socials.length > 0 && <div className="profile-socials">{draft.socials.map((social, index) => <a key={index} href={social.url} rel="noopener noreferrer">{social.label}</a>)}</div>}
    <div className="profile-links">{draft.links.map(link => <a key={link.id} href={'/api/visit/' + handle + '?link=' + link.id}
      className={'profile-link' + (link.id === draft.featured ? ' featured' : '')}><span>{link.title}</span><span aria-hidden="true">↗</span></a>)}</div>
  </div><ViewTracker handle={handle} /></main>;
}
