import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { PublicProfileContent } from '@/app/u/[handle]/PublicProfileContent';
import { starter } from '@/lib/profile';

export const metadata: Metadata = {
  title: 'Sample public portfolio',
  robots: { index: false, follow: true },
};

const draft = starter('Sam Rivera');
draft.bio = 'Independent designer · Brand identity & illustration';
draft.nameFont = 'editorial';
draft.design.gradient = 'apricot';
draft.links = [
  { id: '00000000-0000-4000-8000-000000000001', title: 'Selected projects', url: '/demo', visible: true, icon: 'portfolio' },
  { id: '00000000-0000-4000-8000-000000000002', title: 'Instagram', url: 'https://www.instagram.com/', visible: true, icon: 'instagram', iconColor: 'brand' },
  { id: '00000000-0000-4000-8000-000000000003', title: 'Explore the editor', url: '/demo', visible: true, icon: 'portfolio' },
];
draft.featured = draft.links[0].id;

export default async function SampleProfile() {
  const requestHeaders = await headers();
  const host = requestHeaders.get('host') || 'localhost:3000';
  const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
  const origin = local ? 'http://' + host : process.env.NEXT_PUBLIC_SITE_URL || 'https://' + host;
  const canonical = new URL('/demo/profile', origin).href;
  return <main className="public-shell">
    <PublicProfileContent draft={draft} handle="sam-rivera" canonical={canonical} sampleBanner="/sample-profile-banner.svg" />
  </main>;
}
