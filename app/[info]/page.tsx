import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { analyticsBrowserCookie } from '@/lib/analytics-browser';

const pages = {
  privacy: 'Privacy',
  cookies: 'Cookie preferences',
  explore: 'Explore Portfolio Link',
  more: 'More from Portfolio Link',
};

async function savePreference(form: FormData) {
  'use server';
  const enabled = form.get('analytics') === 'on';
  const jar = await cookies();
  jar.set('portfolio_analytics', enabled ? 'on' : 'off', {
    path: '/', httpOnly: true, sameSite: 'lax', maxAge: 60 * 60 * 24 * 365,
  });
  if (!enabled) jar.delete(analyticsBrowserCookie);
  redirect('/cookies?saved=1');
}

export function generateStaticParams() {
  return Object.keys(pages).map(info => ({ info }));
}

export default async function InfoPage({ params, searchParams }: {
  params: Promise<{ info: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  const { info } = await params;
  if (!Object.hasOwn(pages, info)) notFound();
  return <main className="info-page">
    <Link className="brand" href="/">Portfolio Link</Link>
    <h1>{pages[info as keyof typeof pages]}</h1>
    {info === 'privacy' && <>
      <p>Public profiles show the name, bio, images, and links the account owner chooses to publish. Drafts are available to the account owner while editing.</p>
      <p>Portfolio Link uses cookies to keep people signed in and remember analytics preferences. When analytics is enabled, a 90-day browser cookie helps estimate how many browsers visited each profile. Profile owners can also see aggregate views and clicks by device and country, and views by referring site. Analytics stores country codes and referring hostnames. External sites have their own privacy practices.</p>
      <Link href="/cookies">Manage cookie preferences</Link>
    </>}
    {info === 'cookies' && <>
      <p>Essential cookies keep sign-in and preferences working. You can choose whether your visits and clicks count toward creator Insights.</p>
      <form action={savePreference}>
        <label className="preference-check"><input type="checkbox" name="analytics" defaultChecked={(await cookies()).get('portfolio_analytics')?.value !== 'off'} /> Include my visits and clicks in Insights</label>
        <button className="button primary">Save preferences</button>
      </form>
      {(await searchParams).saved === '1' && <p role="status">Preferences saved.</p>}
    </>}
    {info === 'explore' && <>
      <p>Open a sample profile in the live phone preview and see how links, themes, and profile headers work.</p>
      <Link className="button primary" href="/demo">Explore the interactive demo</Link>
    </>}
    {info === 'more' && <>
      <p>Bring your work, social profiles, and favorite links together on a page you can share anywhere.</p>
      <div className="hero-actions"><Link className="button primary" href="/auth?mode=signup">Create your page</Link><Link href="/demo">Try the editor</Link></div>
    </>}
  </main>;
}
