import { StudioNavigation } from './StudioNavigation';
import { activeStudioHandle, studioAccount, studioProfiles } from '@/lib/data';
import { identity } from '@/lib/supabase/server';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Studio', robots: { index: false, follow: false } };

export default async function StudioLayout({ children }: { children: React.ReactNode }) {
  const owner = await identity();
  if (!owner) return children;
  const [profiles, activeHandle, account] = await Promise.all([
    studioProfiles(owner), activeStudioHandle(owner), studioAccount(owner),
  ]);
  return <div className="studio-layout">
    <StudioNavigation profiles={profiles} activeHandle={activeHandle} free={account.plan === 'free'} />
    <main className="studio-main">{children}</main>
  </div>;
}
