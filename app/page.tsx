import Link from 'next/link';
import { ArrowRight, ArrowUpRight, BarChart3, Globe2, LayoutGrid, Mail, MousePointer2, QrCode } from 'lucide-react';
import { PlanCards } from './PlanCards';
import { SiteFooter } from './SiteFooter';
import { SiteHeader } from './SiteHeader';
import { ProductTour } from './ProductTour';
import { FeatureArtwork, PortfolioPreview } from './MarketingArtwork';
import { billingOffers } from '@/lib/billing';
import type { Metadata } from 'next';
import styles from './marketing.module.css';

export const metadata: Metadata = { alternates: { canonical: '/' } };
export const revalidate = 300;

const features = [
  { kind: 'portfolio' as const, icon: LayoutGrid, title: 'Show the work you want more of', text: 'Put your best projects, images, videos, testimonials, and résumé on a page of your own.' },
  { kind: 'enquiries' as const, icon: Mail, title: 'Make the next step obvious', text: 'Add a project enquiry form, collect email signups, or let visitors reach you on WhatsApp.' },
  { kind: 'insights' as const, icon: BarChart3, title: 'See what visitors explore', text: 'Use Insights to see which links get clicks and where people find your page.' },
];

const steps = [
  { icon: MousePointer2, title: 'Build in Studio', text: 'Pick a layout, add your bio and projects, then preview your page as visitors will see it.' },
  { icon: Globe2, title: 'Publish when ready', text: 'Choose a handle and publish. Future edits stay in your draft until you publish again.' },
  { icon: QrCode, title: 'Share your page', text: 'Put your link in a social bio, proposal, or email signature. Download a QR code for print.' },
];

export default async function Home() {
  const offers = await billingOffers();
  return <div className={`${styles.shell} ${styles.home}`}>
    <SiteHeader />
    <main id="main-content">
      <section className={styles.hero}>
        <div className={styles.heroCopy}>
          <h1>Your work.<br /><em>One link.</em></h1>
          <p>Give your projects, socials, and services a place of their own. Build it in Studio and share it anywhere.</p>
          <div className="hero-actions">
            <Link className="button primary" href="/auth?mode=signup">Create your portfolio <ArrowUpRight size={18} aria-hidden="true" /></Link>
            <Link className="text-link" href="/demo">Try the editor <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
        </div>
        <PortfolioPreview />
      </section>
      <section id="features" className={styles.section}>
        <h2>From first look to first conversation.</h2>
        <div className={styles.features}>{features.map(({ kind, icon: Icon, title, text }) => <article key={title} className={`${styles.feature} ${styles[kind]}`}>
          <FeatureArtwork kind={kind} />
          <span className={styles.icon}><Icon size={22} aria-hidden="true" /></span><h3>{title}</h3><p>{text}</p>
        </article>)}</div>
      </section>
      <section id="how-it-works" className={`${styles.section} ${styles.workflow}`}>
        <div><h2>How Foliolynk works</h2><Link className="text-link" href="/demo">Try it in the editor <ArrowUpRight size={16} aria-hidden="true" /></Link></div>
        <ol>{steps.map(({ icon: Icon, title, text }) => <li key={title} className={styles.step}>
          <span className={styles.icon}><Icon size={21} aria-hidden="true" /></span><div><h3>{title}</h3><p>{text}</p></div>
        </li>)}</ol>
      </section>
      <ProductTour />
      <section id="services" className={`${styles.section} ${styles.services}`}>
        <h2>Give clients a place to start.</h2>
        <div><p>Show what you offer, whether you’re available, and examples of past work. Add a booking link or ask about a project’s scope and budget through your enquiry form.</p>
          <Link className="text-link" href="/demo">Explore the portfolio editor <ArrowUpRight size={16} aria-hidden="true" /></Link></div>
      </section>
      <section id="who-its-for" className={`${styles.section} ${styles.audience}`}>
        <h2>What would you put on your link?</h2>
        <div className={styles.features}>
          <article className={`${styles.feature} ${styles.portfolio}`}>
            <h3>Creators</h3><p>Put your latest video, social profiles, and email signup in one place. Share the page from your Instagram bio.</p>
          </article>
          <article className={`${styles.feature} ${styles.enquiries}`}>
            <h3>Freelancers</h3><p>Show your best work, list your services, and give potential clients an enquiry form for their project and budget.</p>
          </article>
          <article className={`${styles.feature} ${styles.insights}`}>
            <h3>Job seekers</h3><p>Send recruiters one page with a few strong projects, your résumé, and a link to LinkedIn.</p>
          </article>
        </div>
      </section>
      <section className={`${styles.section} ${styles.testimonials}`}>
        <h2>Let clients speak for your work.</h2>
        <div><p>Add a testimonial alongside the project it describes. Name the client with their permission and link to the original feedback when it’s public.</p>
          <Link className="text-link" href="/demo">Try testimonial blocks in Studio <ArrowUpRight size={16} aria-hidden="true" /></Link>
        </div>
      </section>
      <section id="pricing" className={`${styles.section} ${styles.pricing}`}>
        <h2>Pricing</h2><p>Start free with up to three profiles. Upgrade for more control over your portfolio’s appearance.</p>
        <PlanCards offers={offers} />
      </section>
      <section className={`${styles.section} ${styles.faq}`}>
        <div><h2>Frequently asked questions</h2><Link className="text-link" href="/help">Visit the help center <ArrowUpRight size={16} aria-hidden="true" /></Link></div>
        <div>
          <details><summary>Do I need to know how to code?</summary><p>Choose a layout, add your content, and preview your page in the editor before publishing. No coding is required.</p></details>
          <details><summary>Can I edit my portfolio after publishing?</summary><p>Yes. Studio saves your edits to a private draft. Publish again when the updates are ready to go live.</p></details>
          <details><summary>Where can I share my page?</summary><p>Share your public link anywhere links are accepted. You can also download a QR code for printed materials.</p></details>
        </div>
      </section>
      <section className={styles.closing}>
        <h2>Give your work a home.</h2>
        <Link className="button" href="/auth?mode=signup">Create your portfolio <ArrowUpRight size={18} aria-hidden="true" /></Link>
      </section>
    </main>
    <SiteFooter />
  </div>;
}
