import { revalidateTag } from 'next/cache';
import { z } from 'zod';
import { checked, creator, problem, sameOrigin } from '@/lib/data';
import { draftSchema, handleSchema, snapshot, starter } from '@/lib/profile';
import { database, identity } from '@/lib/supabase/server';

type Context = { params: Promise<{ action: string }> };
const editSchema = z.object({ revision: z.number().int().nonnegative(), draft: draftSchema });
const publishSchema = editSchema.pick({ revision: true });

export async function GET(_: Request, { params }: Context) {
  const owner = await identity();
  if (!owner) return problem('Sign in to continue.', 401);
  const { action } = await params;
  if (action === 'state') return Response.json(await creator(owner));
  return problem('Unknown action.', 404);
}

export async function POST(request: Request, { params }: Context) {
  if (!sameOrigin(request)) return problem('Invalid origin.', 403);
  const owner = await identity();
  if (!owner) return problem('Sign in to continue.', 401);
  const { action } = await params;
  const db = database();
  if (action === 'resume') {
    const form = await request.formData().catch(() => null);
    const file = form?.get('resume');
    if (!(file instanceof File) || file.type !== 'application/pdf' || file.size > 2097152
      || await file.slice(0, 5).text() !== '%PDF-') return problem('Choose a PDF up to 2 MB.', 400);
    const path = owner + '/' + crypto.randomUUID() + '.pdf';
    const { error } = await db.storage.from('portfolio-resumes').upload(path, file);
    if (error) return problem('Could not upload the résumé. Try again.', 502);
    return Response.json({ path });
  }
  if (action === 'avatar') {
    const form = await request.formData().catch(() => null);
    const file = form?.get('avatar');
    if (!(file instanceof File) || file.size === 0 || file.size > 2097152) return problem('Choose an image up to 2 MB.', 400);
    const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
    const prefix = Buffer.from(bytes).toString('hex');
    const ext = file.type === 'image/png' && prefix.startsWith('89504e470d0a1a0a') ? 'png'
      : file.type === 'image/jpeg' && prefix.startsWith('ffd8ff') ? 'jpg'
      : file.type === 'image/webp' && prefix.startsWith('52494646') && prefix.slice(16) === '57454250' ? 'webp' : null;
    if (!ext) return problem('Choose a PNG, JPEG, or WebP image.', 400);
    const path = owner + '/' + crypto.randomUUID() + '.' + ext;
    const result = await db.storage.from('portfolio-avatars').upload(path, file);
    if (result.error) return problem('Could not upload image. Try again.', 502);
    return Response.json({ path });
  }
  const body = await request.json().catch(() => null);
  if (action === 'claim') {
    const handle = handleSchema.safeParse(body?.handle);
    if (!handle.success) return problem('Use 3–32 lowercase letters, numbers, or single hyphens between words.', 400);
    const result = await db.from('profiles').insert({ owner_id: owner, handle: handle.data, draft: starter(handle.data) });
    if (result.error?.code === '23505') return problem('This handle is taken or you already have a profile.', 409);
    checked(result);
    revalidateTag('portfolio-ops', { expire: 0 });
    return Response.json({ ok: true });
  }
  if (action === 'save') {
    const parsed = editSchema.safeParse(body);
    if (!parsed.success) return problem('Check the draft fields and try again.', 400);
    const { revision, draft } = parsed.data;
    if (draft.avatar && !draft.avatar.startsWith(owner + '/')) return problem('Invalid avatar.', 400);
    if (draft.banner && !draft.banner.startsWith(owner + '/')) return problem('Invalid banner.', 400);
    if (draft.shareImage && !draft.shareImage.startsWith(owner + '/')) return problem('Invalid sharing image.', 400);
    if (draft.links.some(block => block.image && !block.image.startsWith(owner + '/'))) return problem('Invalid block image.', 400);
    if (draft.links.some(block => block.resumeFile && !block.resumeFile.startsWith(owner + '/'))) return problem('Invalid résumé file.', 400);
    const result = checked(await db.from('profiles').update({ draft, revision: revision + 1 })
      .eq('owner_id', owner).eq('revision', revision).select('revision').maybeSingle());
    return result ? Response.json(result) : problem('A newer draft exists. Your edits are still available in this tab.', 409);
  }
  if (action === 'publish') {
    const parsed = publishSchema.safeParse(body);
    if (!parsed.success) return problem('Invalid revision.', 400);
    const { page } = await creator(owner);
    if (!page || page.revision !== parsed.data.revision) return problem('A newer draft exists.', 409);
    let document;
    try { document = snapshot(page.draft); }
    catch (error) { return problem((error as Error).message, 422); }
    const result = checked(await db.rpc('portfolio_publish', { owner, expected: page.revision, snapshot: document }));
    if (result === 'suspended') return problem('This page is suspended.', 403);
    if (result !== 'published') return problem('A newer draft exists.', 409);
    return Response.json({ revision: page.revision });
  }
  return problem('Unknown action.', 404);
}
