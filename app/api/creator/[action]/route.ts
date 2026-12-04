import { revalidateTag } from 'next/cache';
import { z } from 'zod';
import { checked, creator, problem, sameOrigin, selectStudioProfile, studioProfiles } from '@/lib/data';
import { draftSchema, handleSchema, snapshot, starter } from '@/lib/profile';
import { imageFormat, imageUploadLimit } from '@/lib/profile-image';
import { cashfreeConfig } from '@/lib/billing';
import { database, identity } from '@/lib/supabase/server';

type Context = { params: Promise<{ action: string }> };
const editSchema = z.object({ handle: handleSchema.optional(), revision: z.number().int().nonnegative(), draft: draftSchema });
const publishSchema = editSchema.pick({ handle: true, revision: true });

export async function GET(request: Request, { params }: Context) {
  const owner = await identity();
  if (!owner) return problem('Sign in to continue.', 401);
  const { action } = await params;
  if (action === 'state') {
    const handle = new URL(request.url).searchParams.get('handle') ?? (await studioProfiles(owner))[0]?.handle;
    return Response.json(await creator(owner, handle));
  }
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
    if (!(file instanceof File) || file.size === 0) return problem('Choose an image to upload.', 400);
    if (file.size > imageUploadLimit) return problem('The image is too large. Try a smaller file.', 413);
    const format = imageFormat(new Uint8Array(await file.slice(0, 12).arrayBuffer()));
    if (!format) return problem('Choose a PNG, JPEG, or WebP image.', 400);
    const path = owner + '/' + crypto.randomUUID() + '.' + format.extension;
    const result = await db.storage.from('portfolio-avatars').upload(path, await file.arrayBuffer(), { contentType: format.contentType });
    if (result.error) return problem('Could not upload image. Try again.', 502);
    return Response.json({ path });
  }
  const body = await request.json().catch(() => null);
  if (action === 'claim') {
    const handle = handleSchema.safeParse(body?.handle);
    if (!handle.success) return problem('Use 3–32 lowercase letters, numbers, or single hyphens between words.', 400);
    const name = z.string().trim().min(1).max(60).safeParse(body?.name ?? handle.data);
    if (!name.success) return problem('Enter a profile name up to 60 characters.', 400);
    const result = checked(await db.rpc('portfolio_claim', {
      owner, profile_handle: handle.data, draft: starter(name.data), environment: cashfreeConfig()?.mode ?? null,
    }));
    if (result === 'taken') return problem('This handle is taken.', 409);
    if (result === 'limit') return problem('The Free plan allows up to three profiles.', 409);
    if (result !== 'created') return problem('Could not create your profile.', 409);
    await selectStudioProfile(handle.data);
    revalidateTag('portfolio-ops', { expire: 0 });
    return Response.json({ ok: true });
  }
  if (action === 'save') {
    const parsed = editSchema.safeParse(body);
    if (!parsed.success) return problem('Check the draft fields and try again.', 400);
    const { revision, draft } = parsed.data;
    const handle = parsed.data.handle ?? (await studioProfiles(owner))[0]?.handle;
    if (!handle) return problem('Profile not found.', 404);
    if (draft.avatar && !draft.avatar.startsWith(owner + '/')) return problem('Invalid avatar.', 400);
    if (draft.banner && !draft.banner.startsWith(owner + '/')) return problem('Invalid banner.', 400);
    if (draft.shareImage && !draft.shareImage.startsWith(owner + '/')) return problem('Invalid sharing image.', 400);
    if (draft.socials.some(social => social.image && !social.image.startsWith(owner + '/'))) return problem('Invalid social link image.', 400);
    if (draft.links.some(block => block.image && !block.image.startsWith(owner + '/'))) return problem('Invalid block image.', 400);
    if (draft.links.some(block => block.resumeFile && !block.resumeFile.startsWith(owner + '/'))) return problem('Invalid résumé file.', 400);
    const result = checked(await db.from('profiles').update({ draft, revision: revision + 1 })
      .eq('owner_id', owner).eq('handle', handle).eq('revision', revision).select('revision').maybeSingle());
    return result ? Response.json(result) : problem('A newer draft exists. Your edits are still available in this tab.', 409);
  }
  if (action === 'publish') {
    const parsed = publishSchema.safeParse(body);
    if (!parsed.success) return problem('Invalid revision.', 400);
    const handle = parsed.data.handle ?? (await studioProfiles(owner))[0]?.handle;
    const { page } = await creator(owner, handle);
    if (!page || page.revision !== parsed.data.revision) return problem('A newer draft exists.', 409);
    let document;
    try { document = snapshot(page.draft); }
    catch (error) { return problem((error as Error).message, 422); }
    const result = checked(await db.rpc('portfolio_publish', { owner, profile_handle: page.handle, expected: page.revision, snapshot: document }));
    if (result === 'suspended') return problem('This page is suspended.', 403);
    if (result !== 'published') return problem('A newer draft exists.', 409);
    return Response.json({ revision: page.revision });
  }
  return problem('Unknown action.', 404);
}
