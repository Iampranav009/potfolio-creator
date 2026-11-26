import Link from 'next/link';
import { signOut } from '../auth/actions';

export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return <main><nav className="app-nav">
    <Link className="brand" href="/">Portfolio Link</Link>
    <div className="app-links"><Link href="/studio">Editor</Link><Link href="/studio/insights">Insights</Link><Link href="/studio/account">Account</Link>
      <form action={signOut}><button className="button small">Sign out</button></form></div>
  </nav>{children}</main>;
}
