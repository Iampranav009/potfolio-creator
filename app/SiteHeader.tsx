import Link from 'next/link';
import { ArrowUpRight, Link2 } from 'lucide-react';
import styles from './marketing.module.css';

export function SiteBrand() {
  return <Link className="brand" href="/"><span><Link2 size={20} aria-hidden="true" /></span>Foliolynk</Link>;
}

export function SiteHeader() {
  return <header className={styles.header}>
    <a className={styles.skip} href="#main-content">Skip to content</a>
    <SiteBrand />
    <nav aria-label="Main navigation" className={styles.nav}>
      <Link href="/#features">Features</Link>
      <Link href="/#how-it-works">How it works</Link>
      <Link href="/#pricing">Pricing</Link>
    </nav>
    <div className={styles.account}>
      <Link href="/auth">Sign in</Link>
      <Link className="button primary" href="/auth?mode=signup">Start free <ArrowUpRight size={15} aria-hidden="true" /></Link>
    </div>
  </header>;
}
