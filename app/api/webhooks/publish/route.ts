import { timingSafeEqual } from 'node:crypto';
import { revalidateTag } from 'next/cache';
import { z } from 'zod';
import { checked, problem } from '@/lib/data';
import { handleSchema } from '@/lib/profile';
import { database } from '@/lib/supabase/server';

const eventSchema = z.object({ type: z.literal('INSERT'), schema: z.literal('public'), table: z.literal('activity'),
  record: z.object({ id: z.uuid(), kind: z.literal('publish'), detail: handleSchema }) });

export async function POST(request: Request) {
  const secret = process.env.PORTFOLIO_WEBHOOK_SECRET;
  if (!secret) return problem('Webhook unavailable.', 503);
  const expected = Buffer.from('Bearer ' + secret);
  const provided = Buffer.from(request.headers.get('authorization') ?? '');
  if (expected.length !== provided.length || !timingSafeEqual(expected, provided)) return problem('Forbidden.', 403);
  const event = eventSchema.safeParse(await request.json().catch(() => null));
  if (!event.success) return problem('Invalid event.', 400);
  const { id, detail } = event.data.record;
  try {
    const db = database();
    const existing = checked(await db.from('activity').select('id').eq('id', id).eq('kind', 'publish').eq('detail', detail).maybeSingle());
    if (!existing) return problem('Unknown event.', 404);
    const receipt = checked(await db.from('webhook_receipts').select('id').eq('id', id).maybeSingle());
    if (receipt) return new Response(null, { status: 204 });
    revalidateTag('portfolio-ops', { expire: 0 });
    revalidateTag('portfolio-creator-' + detail, { expire: 0 });
    checked(await db.from('webhook_receipts').upsert({ id }, { onConflict: 'id', ignoreDuplicates: true }));
    return new Response(null, { status: 204 });
  } catch (error) {
    console.error('Publish webhook failed', id, error);
    return problem('Webhook processing failed.', 500);
  }
}
