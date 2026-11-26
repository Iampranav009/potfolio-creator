import Link from 'next/link';
import { ArrowDownRight, ArrowUpRight, Asterisk, Link2 } from 'lucide-react';

export default function Home() {
  return <main className="landing">
    <header className="landing-nav">
      <Link className="brand" href="/"><span><Link2 size={20} /></span>Portfolio Link</Link>
      <nav><Link href="/auth">Sign in</Link><Link className="button primary" href="/auth?mode=signup">Get started <ArrowUpRight size={16} /></Link></nav>
    </header>
    <section className="landing-hero">
      <div className="landing-copy">
        <span className="landing-kicker"><span /> LINK IN BIO</span>
        <h1>All your work.<br />One <em>link.</em></h1>
        <p>Give your projects, socials, and best work a home that feels like you. Share it everywhere with one link.</p>
        <div className="hero-actions"><Link className="button primary" href="/auth?mode=signup">Create your page <ArrowUpRight size={18} /></Link><Link className="text-link" href="/demo">Try the editor <ArrowDownRight size={17} /></Link></div>
      </div>
      <div className="landing-art" aria-label="Example Portfolio Link profile">
        <Asterisk className="art-spark" aria-hidden="true" />
        <div className="art-orbit" aria-hidden="true"></div>
        <div className="phone landing-phone">
          <div className="phone-top"></div>
          <div className="profile landing-profile">
            <div className="art-avatar" aria-hidden="true">S</div>
            <h2>Sam Rivera</h2><p>Designer & visual storyteller</p>
            <div className="profile-links">
              <div className="profile-link featured"><span>Selected work</span><span>↗</span></div>
              <div className="profile-link"><span>Field notes</span><span>↗</span></div>
              <div className="profile-link"><span>Work with me</span><span>↗</span></div>
            </div>
          </div>
        </div>
      </div>
    </section>
  </main>;
}
