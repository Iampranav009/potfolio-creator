export function analyticsDevice(userAgent: string | null) {
  if (!userAgent || /bot\b|crawler|spider|preview/i.test(userAgent)) return 'unknown';
  if (/ipad|tablet|kindle|silk|android(?!.*mobile)/i.test(userAgent)) return 'tablet';
  if (/mobile|iphone|ipod|android|windows phone/i.test(userAgent)) return 'mobile';
  if (/windows nt|macintosh|x11|linux|cros/i.test(userAgent)) return 'desktop';
  return 'unknown';
}
