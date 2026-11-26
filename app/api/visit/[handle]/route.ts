import { publishedProfile } from '@/lib/data';
import { handleSchema, linkUrl } from '@/lib/profile';
import { database } from '@/lib/supabase/server';
import { z } from 'zod';
import { cookies } from 'next/headers';

type Context = { params: Promise<{ handle: string }> };

async function record(handle: string, link_id: string | null) {
  if ((await cookies()).get('portfolio_analytics')?.value === 'off') return;
  try {
    const { error } = await database().from('analytics').insert({ handle, link_id });
    if (error) throw error;
  } catch (error) {
    console.error('Portfolio analytics insert failed', error);
  }
}

export async function POST(request: Request, { params }: Context) {
  if (request.headers.get('sec-fetch-site') === 'cross-site') return new Response(null, { status: 403 });
  const { handle } = await params;
  if (!handleSchema.safeParse(handle).success || !await publishedProfile(handle)) return new Response(null, { status: 404 });
  await record(handle, null);
  return new Response(null, { status: 204 });
}

export async function GET(request: Request, { params }: Context) {
  const { handle } = await params;
  const id = z.uuid().safeParse(new URL(request.url).searchParams.get('link'));
  if (!id.success || !handleSchema.safeParse(handle).success) return new Response(null, { status: 404 });
  const link = (await publishedProfile(handle))?.links.find(link => link.id === id.data);
  if (!link || !linkUrl.safeParse(link.url).success) return new Response(null, { status: 404 });
  await record(handle, link.id);
  return Response.redirect(link.url, 302);
}
