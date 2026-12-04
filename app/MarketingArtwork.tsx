import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, BarChart3, Layers3, Mail } from 'lucide-react';
import styles from './marketing.module.css';

export function PortfolioPreview() {
  return <figure className={styles.preview}>
    <div className={styles.previewOrbit} aria-hidden="true" />
    <Link className={styles.profileShotLink} href="/demo/profile" aria-label="Open the sample public portfolio">
      <Image src="/profile-preview.png" alt="Sam Rivera’s public Foliolynk portfolio with a custom banner, projects, Instagram, and share buttons" width={425} height={680} sizes="(max-width: 760px) 65vw, 260px" loading="eager" />
    </Link>
    <Image className={styles.shareShot} src="/profile-sharing.png" alt="Foliolynk’s share menu with Copy link and Instagram sharing" width={387} height={362} sizes="(max-width: 760px) 48vw, 200px" />
    <figcaption><Link className={styles.sampleLink} href="/demo/profile">Open sample portfolio <ArrowUpRight size={16} aria-hidden="true" /></Link></figcaption>
  </figure>;
}

export function FeatureArtwork({ kind }: { kind: 'portfolio' | 'enquiries' | 'insights' }) {
  if (kind === 'portfolio') return <div className={styles.featureArt} aria-hidden="true">
    <div className={styles.projectStack}><div className={styles.miniPoster} /><div className={styles.miniTile}><Layers3 size={19} /> Selected projects</div></div>
  </div>;

  if (kind === 'enquiries') return <div className={styles.featureArt} aria-hidden="true">
    <div className={styles.messageTile}><Mail size={24} /><div><strong>Project enquiry</strong><span>Let’s work together</span></div></div>
  </div>;

  return <div className={styles.featureArt} aria-hidden="true">
    <div className={styles.chartTile}><div><BarChart3 size={17} /> Profile views</div><div className={styles.bars}><i /><i /><i /><i /><i /><i /></div></div>
  </div>;
}
