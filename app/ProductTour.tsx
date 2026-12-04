'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import styles from './marketing.module.css';

const slides = [
  { title: 'Build in Studio', text: 'Add projects and socials, switch up the theme, and see the changes in the phone preview.', image: '/studio-preview.png', alt: 'Foliolynk Studio editor beside its live phone preview', width: 1128, height: 824, link: '/demo', action: 'Try the editor', tone: styles.tourStudio },
  { title: 'See what visitors see', text: 'Open a published-style page to explore a custom banner, featured links, and an Instagram link.', image: '/profile-preview.png', alt: 'Example public portfolio with a custom banner and Instagram link', width: 425, height: 680, link: '/demo/profile', action: 'Open sample portfolio', tone: styles.tourPublic },
  { title: 'Take your link anywhere', text: 'Copy your portfolio URL, send it through the share menu, or download a QR code from your published page.', image: '/profile-sharing.png', alt: 'Public profile sharing panel with Copy link and social icons', width: 387, height: 362, link: '/demo/profile', action: 'Try sharing the sample', tone: styles.tourShare },
];

export function ProductTour() {
  const rail = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  function showSlide(index: number) {
    const track = rail.current;
    if (!track) return;
    track.scrollTo({ left: track.clientWidth * index });
  }

  return <section id="product-tour" className={`${styles.section} ${styles.tour}`} aria-labelledby="tour-title">
    <div className={styles.tourHeading}>
      <h2 id="tour-title">Take a look around.</h2>
      <div className={styles.tourArrows}>
        <button className="button" type="button" aria-label="Previous preview" aria-controls="tour-rail" disabled={active === 0} onClick={() => showSlide(active - 1)}><ArrowLeft size={20} aria-hidden="true" /></button>
        <button className="button" type="button" aria-label="Next preview" aria-controls="tour-rail" disabled={active === slides.length - 1} onClick={() => showSlide(active + 1)}><ArrowRight size={20} aria-hidden="true" /></button>
      </div>
    </div>
    <div id="tour-rail" className={styles.tourRail} ref={rail} role="region" aria-label="Swipeable product previews" tabIndex={0}
      onScroll={({ currentTarget }) => setActive(Math.round(currentTarget.scrollLeft / currentTarget.clientWidth))}>
      {slides.map(({ title, text, image, alt, width, height, link, action, tone }) => <article className={`${styles.tourSlide} ${tone}`} key={title}>
        <div className={styles.tourCopy}>
          <h3>{title}</h3>
          <p>{text}</p>
          <Link className="text-link" href={link}>{action} <ArrowUpRight size={16} aria-hidden="true" /></Link>
        </div>
        <div className={styles.tourMedia}>
          <Image src={image} alt={alt} width={width} height={height} sizes="(max-width: 760px) 80vw, 530px" />
        </div>
      </article>)}
    </div>
    <div className={styles.tourTabs} role="group" aria-label="Choose a preview">
      {slides.map(({ title }, index) => <button key={title} type="button" aria-current={active === index ? 'true' : undefined} aria-controls="tour-rail" onClick={() => showSlide(index)}>{title}</button>)}
    </div>
  </section>;
}
