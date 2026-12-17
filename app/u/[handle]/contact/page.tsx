import Link from 'next/link';
import { notFound } from 'next/navigation';
import { publishedProfile } from '@/lib/data';
import { handleSchema } from '@/lib/profile';
import { Inquiry } from '../Inquiry';
import type { Metadata } from 'next';

export const metadata: Metadata = { robots: { index: false, follow: true } };

export default async function Contact({ params }: {
  params: Promise<{ handle: string }>;
}) {
  const { handle } = await params;
  if (!handleSchema.safeParse(handle).success) notFound();
  const profile = await publishedProfile(handle);
  if (!profile?.enquiriesEnabled) notFound();

  return <main className="info-page">
    <Link href={'/u/' + handle}>Back to @{handle}</Link>
    <h1>Contact {profile.name}</h1>
    <Inquiry profile={profile} handle={handle} standalone />
  </main>;
}
