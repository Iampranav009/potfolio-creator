'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useRef, useState } from 'react';
import { ChartNoAxesColumn, History, Inbox, Link2, LogOut, Mail, PanelLeft, UserRound } from 'lucide-react';
import { switchProfile } from './profile-actions';
import { signOut } from '../auth/actions';

const links = [
  { href: '/studio', label: 'Editor', icon: Link2 },
  { href: '/studio/insights', label: 'Insights', icon: ChartNoAxesColumn },
  { href: '/studio/enquiries', label: 'Enquiries', icon: Inbox },
  { href: '/studio/subscribers', label: 'Subscribers', icon: Mail },
  { href: '/studio/history', label: 'Version history', icon: History },
  { href: '/studio/account', label: 'Account', icon: UserRound },
];

export function StudioNavigation({ profiles, activeHandle, free }: {
  profiles: { handle: string; name: string | null }[];
  activeHandle?: string;
  free: boolean;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);

  return <>
    <button ref={toggle} type="button" className="studio-nav-toggle button small" aria-controls="studio-sidebar"
      aria-expanded={open} aria-label={open ? 'Close sidebar' : 'Open sidebar'} onClick={() => setOpen(!open)}>
      <PanelLeft size={19} aria-hidden="true" />
    </button>
    <aside id="studio-sidebar" className="studio-sidebar" hidden={!open} onKeyDown={event => {
      if (event.key === 'Escape') { setOpen(false); toggle.current?.focus(); }
    }}>
      <Link href="/" className="brand"><span><Link2 size={19} aria-hidden="true" /></span>Foliolynk</Link>
      <section className="studio-profiles" aria-label="Profiles">
        {profiles.length > 0 && <form action={switchProfile}>
          <label>Profiles
            <select name="handle" key={activeHandle} defaultValue={activeHandle}
              onChange={event => event.currentTarget.form?.requestSubmit()}>
              {profiles.map(profile => <option key={profile.handle} value={profile.handle}>
                {profile.name ? profile.name + ' (@' + profile.handle + ')' : '@' + profile.handle}
              </option>)}
            </select>
          </label>
        </form>}
        {free && profiles.length > 0 && <small>{profiles.length} profiles · Free limit is 3</small>}
        {(!free || profiles.length < 3) && <Link href="/studio/profiles/new" className="button secondary"
          onClick={() => setOpen(false)}>Create profile</Link>}
      </section>
      <nav aria-label="Studio">
        {links.map(({ href, label, icon: Icon }) => <Link key={href} href={href} aria-current={pathname === href ? 'page' : undefined}
          onClick={() => { if (window.matchMedia('(max-width: 760px)').matches) setOpen(false); }}>
          <Icon size={18} aria-hidden="true" />{label}
        </Link>)}
      </nav>
      <form action={signOut}><button className="button secondary"><LogOut size={17} aria-hidden="true" />Sign out</button></form>
    </aside>
  </>;
}
