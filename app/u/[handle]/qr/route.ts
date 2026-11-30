import QRCode from 'qrcode';
import { publishedProfile } from '@/lib/data';
import { handleSchema } from '@/lib/profile';

export async function GET(request: Request, { params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  if (!handleSchema.safeParse(handle).success || !await publishedProfile(handle)) {
    return new Response(null, { status: 404 });
  }
  const profileUrl = new URL('/u/' + handle, process.env.NEXT_PUBLIC_SITE_URL || request.url);
  const vector = new URL(request.url).searchParams.get('format') === 'svg';
  const options = { margin: 4, errorCorrectionLevel: 'M' } as const;
  const filename = 'portfolio-' + handle + '-qr';
  const headers = {
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
  };

  if (vector) {
    const svg = await QRCode.toString(profileUrl.href, { ...options, type: 'svg' });
    return new Response(svg, {
      headers: { ...headers, 'Content-Type': 'image/svg+xml', 'Content-Disposition': 'inline; filename="' + filename + '.svg"' },
    });
  }

  const modules = QRCode.create(profileUrl.href, options).modules.size;
  const scale = Math.ceil(2048 / (modules + 2 * options.margin));
  const png = await QRCode.toBuffer(profileUrl.href, { ...options, scale });
  return new Response(new Uint8Array(png), {
    headers: {
      ...headers,
      'Content-Type': 'image/png',
      'Content-Disposition': 'attachment; filename="' + filename + '.png"',
    },
  });
}
