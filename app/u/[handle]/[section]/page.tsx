import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { revalidateTag } from 'next/cache';
import { publishedProfile } from '@/lib/data';
import { handleSchema } from '@/lib/profile';
import { database } from '@/lib/supabase/server';

const reasons = { spam: 'Spam or scam', harmful: 'Harmful content', identity: 'Impersonation', other: 'Something else' };

export default async function ProfileInfo({ params, searchParams }: {
  params: Promise<{ handle: string; section: string }>;
  searchParams: Promise<{ report?: string }>;
}) {
  const { handle, section } = await params;
  if ((section !== 'about' && section !== 'report') || !handleSchema.safeParse(handle).success) notFound();
  const profile = await publishedProfile(handle);
  if (!profile) notFound();

  async function submitReport(form: FormData) {
    'use server';
    const page = '/u/' + handle + '/report';
    const reason = String(form.get('reason') ?? '');
    if (!Object.hasOwn(reasons, reason)) redirect(page + '?report=invalid');
    if (!await publishedProfile(handle)) notFound();
    if (!form.get('website')) {
      const { error } = await database().from('activity').insert({
        kind: 'report', detail: '@' + handle + ' · ' + reasons[reason as keyof typeof reasons],
      });
      if (error && error.code !== '23505') redirect(page + '?report=failed');
      revalidateTag('portfolio-ops', { expire: 0 });
    }
    redirect(page + '?report=sent');
  }

  const result = (await searchParams).report;
  return <main className="info-page">
    <Link className="brand" href={'/u/' + handle}>Back to @{handle}</Link>
    <h1>{section === 'about' ? 'About this account' : 'Report page'}</h1>
    {section === 'about' ? <>
      <h2>{profile.name}</h2>
      <p>@{handle}</p>
      {profile.bio && <p>{profile.bio}</p>}
      <Link href={'/u/' + handle}>View public profile</Link>
    </> : result === 'sent' ? <p role="status">Thanks. Your report was sent for review.</p> : <>
      <p>Tell Portfolio Link why this profile should be reviewed.</p>
      {result === 'failed' && <p role="alert">The report couldn’t be sent. Try again shortly.</p>}
      {result === 'invalid' && <p role="alert">Choose a reason for your report.</p>}
      <form action={submitReport}>
        <label>Reason<select name="reason" required defaultValue=""><option value="" disabled>Select a reason</option>
          {Object.entries(reasons).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></label>
        <div hidden><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
        <button className="button primary">Send report</button>
      </form>
    </>}
  </main>;
}
