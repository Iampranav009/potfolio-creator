import QRCode from 'qrcode';
import { publishedProfile } from '@/lib/data';
import { handleSchema } from '@/lib/profile';

export async function GET(request: Request, { params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  if (!handleSchema.safeParse(handle).success || !await publishedProfile(handle)) {
    return new Response(null, { status: 404 });
  }
  const profileUrl = new URL('/u/' + handle, process.env.NEXT_PUBLIC_SITE_URL || request.url);
  const png = await QRCode.toBuffer(profileUrl.href, { width: 512, margin: 4, errorCorrectionLevel: 'M' });
  return new Response(new Uint8Array(png), {
    headers: {
      'Content-Type': 'image/png',
      'Content-Disposition': 'attachment; filename="portfolio-' + handle + '-qr.png"',
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
