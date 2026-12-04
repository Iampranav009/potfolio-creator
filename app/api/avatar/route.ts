import { publishedProfile } from '@/lib/data';
import { blockUsesImage, handleSchema, isBlockActive, storedImagePath } from '@/lib/profile';
import { database, identity } from '@/lib/supabase/server';

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const path = query.get('path');
  if (!path || !storedImagePath.test(path)) return new Response(null, { status: 404 });
  const handle = handleSchema.safeParse(query.get('handle'));
  if (handle.success) {
    const profile = await publishedProfile(handle.data);
    if (!profile) return new Response(null, { status: 404 });
    const usedByBlock = profile.links.some(block => block.image === path && blockUsesImage(block) && isBlockActive(block));
    const usedBySocial = profile.socials.some(social => social.image === path);
    if (profile.avatar !== path && profile.banner !== path && profile.shareImage !== path && !usedByBlock && !usedBySocial) return new Response(null, { status: 404 });
  } else {
    const owner = await identity();
    if (!owner || !path.startsWith(owner + '/')) return new Response(null, { status: 404 });
  }
  const { data, error } = await database().storage.from('portfolio-avatars').download(path);
  if (error || !data) return new Response(null, { status: 404 });
  const contentType = path.endsWith('.png') ? 'image/png' : path.endsWith('.jpg') ? 'image/jpeg' : 'image/webp';
  return new Response(data, { headers: { 'Content-Type': contentType, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' } });
}
