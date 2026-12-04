import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { SiteBrand } from './SiteHeader';
import styles from './marketing.module.css';

const groups = [
  { title: 'Product', links: [['Features', '/#features'], ['How it works', '/#how-it-works'], ['Pricing', '/#pricing'], ['Try the editor', '/demo']] },
  { title: 'Resources', links: [['About', '/about'], ['Help center', '/help']] },
  { title: 'Policies', links: [['Privacy policy', '/privacy'], ['Terms and conditions', '/terms'], ['Cookie preferences', '/cookies']] },
];

export function SiteFooter() {
  return <footer className={styles.footer}>
    <div className={styles.footerGrid}>
      <div><SiteBrand /><p>A portfolio for your work, services, and the people who want to reach you.</p></div>
      {groups.map(({ title, links }) => <nav aria-label={title} key={title}>
        <h2>{title}</h2>
        {links.map(([label, href]) => <Link key={href} href={href}>{label}</Link>)}
      </nav>)}
    </div>
    <div className={styles.footerEnd}>
      <span>© {new Date().getFullYear()} Foliolynk</span>
      <a href="https://sarvana-nine.vercel.app/">Developed by Sarvana Studio <ArrowUpRight size={14} aria-hidden="true" /></a>
    </div>
  </footer>;
}
