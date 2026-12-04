import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { analyticsBrowserCookie } from '@/lib/analytics-browser';
import { SiteFooter } from '../SiteFooter';
import { SiteHeader } from '../SiteHeader';
import styles from '../marketing.module.css';

const pages = {
  privacy: 'Privacy policy',
  terms: 'Terms and conditions',
  about: 'About Foliolynk',
  help: 'Help with Foliolynk',
  cookies: 'Cookie preferences',
  explore: 'Explore Foliolynk',
  more: 'More from Foliolynk',
};

const descriptions: Record<keyof typeof pages, string> = {
  privacy: 'What Foliolynk collects when you create an account, publish a profile, or visit a portfolio.',
  terms: 'The terms for using Studio, publishing content, and subscribing to a paid plan.',
  about: 'A portfolio builder for freelancers, creators, and professionals.',
  help: 'Build, publish, share, and manage your Foliolynk portfolio.',
  cookies: 'Manage how your visits and clicks contribute to creator Insights.',
  explore: 'Get a feel for Studio with an editable sample portfolio.',
  more: 'Get started with Studio or explore the editor first.',
};

export async function generateMetadata({ params }: { params: Promise<{ info: string }> }) {
  const { info } = await params;
  return { title: Object.hasOwn(pages, info) ? pages[info as keyof typeof pages] : 'Foliolynk',
    description: descriptions[info as keyof typeof pages],
    alternates: Object.hasOwn(pages, info) ? { canonical: '/' + info } : undefined,
    robots: info === 'cookies' ? { index: false, follow: true } : undefined };
}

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
  const page = info as keyof typeof pages;
  return <div className={styles.shell}>
    <SiteHeader />
    <main id="main-content">
      <header className={styles.infoHero}>
        <h1>{pages[page]}</h1>
        <p>{descriptions[page]}</p>
      </header>
      <div className={styles.infoContent}>
        {info === 'privacy' && <>
          <h2>Accounts and published content</h2><p>We use your account email to provide sign-in and account recovery. Studio saves your profile details, uploaded files, and edits. Your public page displays the content you choose to publish. Visitors may copy or share public content.</p>
          <h2>Enquiries and email signups</h2><p>Submitting an enquiry or signing up for updates shares the information you enter with the profile owner. Contact the profile owner to ask them to remove your information from their subscriber list.</p>
          <h2>Cookies and profile analytics</h2><p>Cookies keep you signed in and remember analytics preferences. When analytics is enabled, a 90-day browser cookie helps estimate how many browsers visited each profile. Creators see aggregate views and clicks by device and country, and views by referring site.</p>
          <Link href="/cookies">Manage cookie preferences</Link>
          <h2>Billing and external services</h2><p>If you subscribe through online checkout, Cashfree Payments receives the email and mobile number used for checkout and handles your payment details. Foliolynk stores subscription references and status to provide paid features. External sites linked from profiles have their own privacy practices.</p>
        </>}
        {info === 'terms' && <>
          <h2>Your account and content</h2><p>You are responsible for keeping your sign-in credentials secure and for the content you publish. Upload only material you own or have permission to share. By publishing, you allow Foliolynk to host and display that content on your page.</p>
          <h2>Acceptable use</h2><p>Do not use Foliolynk to impersonate others, send spam, distribute harmful content, or publish material that violates someone else’s rights. We may restrict or remove a profile that violates these terms. Visitors can use the report link on a public profile.</p>
          <h2>Paid plans</h2><p>Checkout shows the price, billing interval, and applicable taxes before you confirm. Subscriptions renew on the interval shown at checkout until canceled. Use Billing in Studio to manage a subscription bought through online checkout.</p>
          <Link href="/privacy">Read the privacy policy</Link>
        </>}
        {info === 'about' && <>
          <p>Foliolynk gives freelancers, creators, and professionals one public page for their work, services, and contact links.</p>
          <p>Use Studio to assemble project cards and media, preview your changes, then publish when the page is ready. Visitors can send enquiries and subscribe to updates when you enable those options.</p>
          <Link className="button primary" href="/demo">Try the editor</Link>
        </>}
        {info === 'help' && <>
          <h2>Publish or update a portfolio</h2><p>Open Studio, add your content, and select Publish. Editing a draft keeps your public page as it was until you publish again.</p>
          <h2>Share and manage your plan</h2><p>Open your published page to copy its link or download its QR code. Visit your Studio account to compare plans and manage your subscription.</p>
          <div className="hero-actions"><Link href="/studio/account">Plans and billing</Link><Link href="/auth?mode=forgot">Reset your password</Link></div>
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
      </div>
    </main>
    <SiteFooter />
  </div>;
}
