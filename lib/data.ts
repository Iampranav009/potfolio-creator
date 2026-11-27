import { cache } from 'react';
import { unstable_cache } from 'next/cache';
import { database, publicDatabase } from './supabase/server';
import { draftSchema } from './profile';

export function checked<T>({ data, error }: { data: T; error: { message: string } | null }) {
  if (error) throw new Error(error.message);
  return data;
}

export async function creator(owner: string) {
  const db = database();
  const [account, profile] = await Promise.all([
    db.from('accounts').select('plan,is_admin').eq('id', owner).single(),
    db.from('profiles').select('handle,revision,suspended,draft').eq('owner_id', owner).maybeSingle(),
  ]);
  const user = checked(account)!;
  const page = checked(profile);
  if (!page) return { user, page: null };
  const published = checked(await db.from('published_profiles').select('revision').eq('handle', page.handle).maybeSingle());
  return { user, page: { ...page, draft: draftSchema.parse(page.draft), published_revision: published?.revision ?? null,
    plan: user.plan as 'free' | 'pro' } };
}

export const publishedProfile = cache(async (handle: string) => {
  const row = checked(await publicDatabase().from('published_profiles').select('document').eq('handle', handle).maybeSingle());
  return row ? draftSchema.parse(row.document) : null;
});

export function creatorPublication(handle: string, revision: number) {
  return unstable_cache(async () => {
    const row = checked(await database().from('published_profiles').select('document')
      .eq('handle', handle).eq('revision', revision).maybeSingle());
    return row ? draftSchema.parse(row.document) : null;
  }, ['portfolio-creator-publication', handle, String(revision)], {
    tags: ['portfolio-creator-' + handle], revalidate: 30,
  })();
}

export async function profileHasProPlan(handle: string) {
  const db = database();
  const { data: profile } = await db.from('profiles').select('owner_id').eq('handle', handle).maybeSingle();
  if (!profile) return false;
  const { data: account } = await db.from('accounts').select('plan').eq('id', profile.owner_id).maybeSingle();
  return account?.plan === 'pro';
}

async function readAll<T>(range: (start: number, end: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>) {
  const rows: T[] = [];
  const size = 500;
  for (let start = 0; ; start += size) {
    const batch = checked(await range(start, start + size - 1)) ?? [];
    rows.push(...batch);
    if (batch.length < size) return rows;
  }
}

export async function readOpsSummary() {
  const db = database();
  const [accounts, profiles, published, activity] = await Promise.all([
    readAll((start, end) => db.from('accounts').select('id,email,plan,created_at').order('id').range(start, end)),
    readAll((start, end) => db.from('profiles').select('owner_id,handle,suspended').order('owner_id').range(start, end)),
    readAll((start, end) => db.from('published_profiles').select('handle,published_at').order('handle').range(start, end)),
    db.from('activity').select('*').order('created_at', { ascending: false }).limit(100),
  ]);
  const profileByOwner = new Map(profiles.map(profile => [profile.owner_id, profile]));
  const publishedByHandle = new Map(published.map(page => [page.handle, page.published_at]));
  return {
    users: accounts.map(user => {
      const profile = profileByOwner.get(user.id);
      return { ...user, handle: profile?.handle ?? '', suspended: profile?.suspended ?? false,
        published: profile ? publishedByHandle.get(profile.handle) ?? null : null };
    }),
    activity: checked(activity)!,
  };
}

export async function exportEnquiries(owner: string) {
  const db = database();
  const profile = checked(await db.from('profiles').select('handle').eq('owner_id', owner).maybeSingle());
  if (!profile) return null;
  return readAll((start, end) => db.from('portfolio_enquiries')
    .select('name,email,message,created_at,budget,service,status').eq('handle', profile.handle)
    .order('created_at', { ascending: false }).order('id').range(start, end));
}

export async function exportSubscribers(owner: string) {
  const db = database();
  const profile = checked(await db.from('profiles').select('handle').eq('owner_id', owner).maybeSingle());
  if (!profile) return null;
  return readAll((start, end) => db.from('portfolio_subscribers')
    .select('email,created_at').eq('handle', profile.handle).is('unsubscribed_at', null)
    .order('created_at', { ascending: false }).order('email').range(start, end));
}

export async function enquiryNotificationRecipient(handle: string) {
  const db = database();
  const profile = checked(await db.from('profiles').select('owner_id').eq('handle', handle).maybeSingle());
  if (!profile) return null;
  const { data: { user }, error } = await db.auth.admin.getUserById(profile.owner_id);
  if (error) throw error;
  return user?.email_confirmed_at ? user.email ?? null : null;
}

export const opsSummary = unstable_cache(readOpsSummary, ['portfolio-ops'], { tags: ['portfolio-ops'], revalidate: 15 });

export async function isAdmin(actor: string) {
  return !!checked(await database().from('accounts').select('is_admin').eq('id', actor).maybeSingle())?.is_admin;
}

export function problem(message: string, status: number) {
  return Response.json({ message }, { status });
}

export function sameOrigin(request: Request) {
  const origin = request.headers.get('origin');
  const site = process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;
  return origin === new URL(site).origin;
}
