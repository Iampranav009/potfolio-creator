import { cache } from 'react';
import { unstable_cache } from 'next/cache';
import { cookies } from 'next/headers';
import { database, publicDatabase } from './supabase/server';
import { draftSchema } from './profile';
import { cashfreeConfig } from './billing';

export function checked<T>({ data, error }: { data: T; error: { message: string } | null }) {
  if (error) throw new Error(error.message);
  return data;
}

export const studioAccount = cache(async (owner: string) => {
  const [account, subscription] = await Promise.all([
    database().from('accounts').select('plan,is_admin').eq('id', owner).single(),
    paidSubscription(owner),
  ]);
  const record = checked(account)!;
  return { ...record, plan: (subscription?.active ? 'pro' : record.plan) as 'free' | 'pro' };
});

export const studioProfiles = cache((owner: string) => {
  const db = database();
  return readAll((start, end) => db.from('profiles').select('handle,name:draft->>name').eq('owner_id', owner)
    .order('created_at').order('handle').range(start, end));
});

export async function selectStudioProfile(handle: string) {
  (await cookies()).set('studio-profile', handle, {
    httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/',
  });
}

export const activeStudioHandle = cache(async (owner: string) => {
  const [profiles, store] = await Promise.all([studioProfiles(owner), cookies()]);
  const preferred = store.get('studio-profile')?.value;
  return profiles.find(profile => profile.handle === preferred)?.handle ?? profiles[0]?.handle;
});

export async function creator(owner: string, handle?: string) {
  const db = database();
  const [user, selected] = await Promise.all([studioAccount(owner), handle ?? activeStudioHandle(owner)]);
  const page = selected ? checked(await db.from('profiles').select('handle,revision,suspended,draft')
    .eq('owner_id', owner).eq('handle', selected).maybeSingle()) : null;
  if (!page) return { user, page: null };
  const published = checked(await db.from('published_profiles').select('revision').eq('handle', page.handle).maybeSingle());
  return { user, page: { ...page, draft: draftSchema.parse(page.draft), published_revision: published?.revision ?? null,
    plan: user.plan } };
}

export const publishedProfile = cache(async (handle: string) => {
  const row = checked(await publicDatabase().from('published_profiles').select('document').eq('handle', handle).maybeSingle());
  return row ? draftSchema.parse(row.document) : null;
});

export async function publishedProfilesForSitemap() {
  return readAll((start, end) => publicDatabase().from('published_profiles')
    .select('handle,published_at,document').order('handle').range(start, end));
}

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
  return account?.plan === 'pro' || !!(await paidSubscription(profile.owner_id))?.active;
}

export const paidSubscription = cache(async (owner: string) => {
  const config = cashfreeConfig();
  if (!config) return null;
  const db = database();
  const [subscription, access] = await Promise.all([
    db.from('portfolio_subscriptions').select('subscription_id,plan_id,status,closed').eq('owner_id', owner)
      .eq('mode', config.mode).order('closed').order('created_at', { ascending: false }).limit(1).maybeSingle(),
    db.rpc('portfolio_subscription_access_until', { account: owner, environment: config.mode }),
  ]);
  if (subscription.error || access.error) console.error('Could not check Cashfree subscription status.');
  return subscription.data ? { ...subscription.data, active: !!access.data, accessUntil: access.data as string | null } : null;
});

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
    readAll((start, end) => db.from('profiles').select('owner_id,handle,suspended').order('owner_id').order('created_at').order('handle').range(start, end)),
    readAll((start, end) => db.from('published_profiles').select('handle,published_at').order('handle').range(start, end)),
    db.from('activity').select('*').order('created_at', { ascending: false }).limit(100),
  ]);
  const profilesByOwner = Map.groupBy(profiles, profile => profile.owner_id);
  const publishedByHandle = new Map(published.map(page => [page.handle, page.published_at]));
  const users = accounts.map(user => ({
    ...user,
    profiles: (profilesByOwner.get(user.id) ?? []).map(profile => ({
      handle: profile.handle, suspended: profile.suspended, published: publishedByHandle.get(profile.handle) ?? null,
    })),
  }));
  return { users, activity: checked(activity)! };
}

export async function exportEnquiries(owner: string, handle?: string) {
  const db = database();
  const { page: profile } = await creator(owner, handle);
  if (!profile) return null;
  return readAll((start, end) => db.from('portfolio_enquiries')
    .select('name,email,phone,answers,message,created_at,budget,service,status').eq('handle', profile.handle)
    .order('created_at', { ascending: false }).order('id').range(start, end));
}

export async function exportSubscribers(owner: string, handle?: string) {
  const db = database();
  const { page: profile } = await creator(owner, handle);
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
  if (!origin) return false;
  const destination = new URL(request.url);
  const configuredOrigin = URL.parse(process.env.NEXT_PUBLIC_SITE_URL || '')?.origin;
  if (origin === destination.origin || origin === configuredOrigin) return true;

  // The platform may rewrite the URL before handing the request to Next.js.
  // For aliases, require the browser to confirm this is a same-origin request.
  const browserOrigin = URL.parse(origin);
  return request.headers.get('sec-fetch-site') === 'same-origin'
    && !!browserOrigin
    && browserOrigin.origin === origin
    && browserOrigin.host === request.headers.get('host');
}
