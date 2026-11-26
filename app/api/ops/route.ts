import { revalidateTag } from 'next/cache';
import { z } from 'zod';
import { checked, isAdmin, opsSummary, problem, readOpsSummary, sameOrigin } from '@/lib/data';
import { database, identity } from '@/lib/supabase/server';

const changeSchema = z.object({ subject: z.uuid(), action: z.enum(['plan', 'suspend', 'restore']), value: z.string().trim().min(1).max(300) });

export async function GET() {
  const actor = await identity();
  if (!actor || !await isAdmin(actor)) return problem('Forbidden.', 403);
  return Response.json(await opsSummary());
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return problem('Invalid origin.', 403);
  const actor = await identity();
  if (!actor || !await isAdmin(actor)) return problem('Forbidden.', 403);
  const parsed = changeSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return problem('Provide a valid change and reason.', 400);
  const { subject, action, value } = parsed.data;
  if (action === 'plan' && value !== 'free' && value !== 'pro') return problem('Invalid plan.', 400);
  const result = checked(await database().rpc('portfolio_moderate', { actor, subject, action, value }));
  if (result === 'forbidden') return problem('Forbidden.', 403);
  revalidateTag('portfolio-ops', { expire: 0 });
  return Response.json(await readOpsSummary());
}
