import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { z } from 'zod';
import { publishedProfile } from '@/lib/data';
import { handleSchema } from '@/lib/profile';
import { database } from '@/lib/supabase/server';

const emailSchema = z.string().trim().max(254).pipe(z.email());

export default async function Subscribe({ params, searchParams }: {
  params: Promise<{ handle: string }>;
  searchParams: Promise<{ status?: string }>;
}) {
  const { handle } = await params;
  if (!handleSchema.safeParse(handle).success) notFound();
  const profile = await publishedProfile(handle);
  if (!profile?.subscribersEnabled) notFound();
  const path = `/u/${handle}/subscribe`;
  const { status } = await searchParams;

  async function submit(form: FormData) {
    'use server';
    if (form.get('website')) redirect(path + '?status=received');
    const email = emailSchema.safeParse(form.get('email'));
    if (!email.success || form.get('consent') !== 'on') redirect(path + '?status=invalid');
    const { data, error } = await database().rpc('portfolio_subscribe', { profile_handle: handle, subscriber_email: email.data });
    if (data === 'closed') notFound();
    redirect(path + '?status=' + (!error && (data === 'received' || data === 'limited') ? data : 'failed'));
  }

  return <main className="info-page">
    <Link href={'/u/' + handle}>Back to @{handle}</Link>
    <h1>Email updates from {profile.name}</h1>
    {status === 'received' ? <p role="status">Thanks for signing up.</p> : <form action={submit}>
      {status === 'limited' && <p role="alert">Too many signups. Try again later.</p>}
      {status === 'invalid' && <p role="alert">Enter a valid email address and confirm you want updates.</p>}
      {status === 'failed' && <p role="alert">Your signup could not be saved. Try again.</p>}
      <label>Email<input type="email" name="email" autoComplete="email" maxLength={254} required /></label>
      <label className="preference-check"><input type="checkbox" name="consent" required /> I want to receive email updates from {profile.name}.</label>
      <div hidden><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <button className="button primary">Sign up</button>
    </form>}
  </main>;
}
