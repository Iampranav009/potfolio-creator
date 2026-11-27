import { publishedProfile } from '@/lib/data';
import { analyticsDevice } from '@/lib/analytics-device';
import { analyticsReferrer } from '@/lib/analytics-referrer';
import { handleSchema, hasDestination, isBlockActive, linkUrl } from '@/lib/profile';
import { database } from '@/lib/supabase/server';
import { z } from 'zod';
import { cookies } from 'next/headers';
import { createHmac, randomUUID } from 'node:crypto';
import { analyticsBrowserCookie } from '@/lib/analytics-browser';

type Context = { params: Promise<{ handle: string }> };

async function record(request: Request, handle: string, link_id: string | null) {
  const jar = await cookies();
  if (jar.get('portfolio_analytics')?.value === 'off') return;
  try {
    const device = analyticsDevice(request.headers.get('user-agent'));
    const source = link_id === null ? (await request.json().catch(() => null))?.source : null;
    const referrer_host = analyticsReferrer(source, request.url);
    let browser_hash = null;
    if (link_id === null) {
      const existing = z.uuidv4().safeParse(jar.get(analyticsBrowserCookie)?.value);
      const id = existing.success ? existing.data : randomUUID();
      if (!existing.success) jar.set(analyticsBrowserCookie, id, {
        path: '/', httpOnly: true, sameSite: 'lax', secure: new URL(request.url).protocol === 'https:', maxAge: 90 * 86400,
      });
      browser_hash = createHmac('sha256', id).update(handle).digest('hex');
    }
    const country = process.env.VERCEL === '1' ? request.headers.get('x-vercel-ip-country') : null;
    const country_code = country && /^[A-Z]{2}$/.test(country) && country !== 'XX' ? country : null;
    const { error } = await database().from('analytics').insert({ handle, link_id, device, referrer_host, browser_hash, country_code });
    if (error) throw error;
  } catch (error) {
    console.error('Portfolio analytics insert failed', error);
  }
}

export async function POST(request: Request, { params }: Context) {
  if (request.headers.get('sec-fetch-site') === 'cross-site') return new Response(null, { status: 403 });
  const { handle } = await params;
  if (!handleSchema.safeParse(handle).success || !await publishedProfile(handle)) return new Response(null, { status: 404 });
  await record(request, handle, null);
  return new Response(null, { status: 204 });
}

export async function GET(request: Request, { params }: Context) {
  const { handle } = await params;
  const id = z.uuid().safeParse(new URL(request.url).searchParams.get('link'));
  if (!id.success || !handleSchema.safeParse(handle).success) return new Response(null, { status: 404 });
  const link = (await publishedProfile(handle))?.links.find(link => link.id === id.data && hasDestination(link) && isBlockActive(link));
  if (link?.kind === 'resume' && link.resumeFile) {
    const { data, error } = await database().storage.from('portfolio-resumes').download(link.resumeFile);
    if (error || !data) return new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } });
    await record(request, handle, link.id);
    return new Response(data, { headers: {
      'Content-Type': 'application/pdf', 'Content-Disposition': 'attachment; filename="resume.pdf"',
      'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff',
    } });
  }
  if (!link || !linkUrl.safeParse(link.url).success) return new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } });
  await record(request, handle, link.id);
  return new Response(null, { status: 302, headers: { Location: new URL(link.url).href, 'Cache-Control': 'no-store' } });
}
