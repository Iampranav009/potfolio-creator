import { publishedProfile } from '@/lib/data';
import { handleSchema, isBlockActive } from '@/lib/profile';
import { contactCard } from '@/lib/contact-card';
import { z } from 'zod';

export async function GET(_request: Request, { params }: { params: Promise<{ handle: string; id: string }> }) {
  const { handle, id } = await params;
  if (!handleSchema.safeParse(handle).success || !z.uuid().safeParse(id).success)
    return new Response(null, { status: 404 });
  const profile = await publishedProfile(handle);
  const block = profile?.links.find(link => link.id === id && link.kind === 'contact' && isBlockActive(link));
  if (!profile || !block || !/^\+?[0-9 ()-]+$/.test(block.contactPhone ?? '') ||
    !/^[0-9]{7,15}$/.test((block.contactPhone ?? '').replace(/\D/g, '')))
    return new Response(null, { status: 404 });
  return new Response(contactCard({
    name: block.contactName?.trim() || profile.name, phone: block.contactPhone!,
    email: block.contactEmail, company: block.contactCompany,
  }), { headers: {
    'Content-Type': 'text/vcard; charset=utf-8',
    'Content-Disposition': 'attachment; filename="' + handle + '-contact.vcf"',
    'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff',
  } });
}
