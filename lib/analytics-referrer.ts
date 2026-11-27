export function analyticsReferrer(value: unknown, site: string) {
  if (typeof value !== 'string' || value.length > 512) return null;
  const url = URL.parse(value);
  const normalize = (host: string) => host.replace(/^www\./, '').replace(/\.$/, '');
  if (!url || !['https:', 'http:'].includes(url.protocol) || url.username || url.password) return null;
  const host = normalize(url.hostname);
  if (host === normalize(new URL(site).hostname) || host.length > 253 || !/^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(host) || /^[\d.]+$/.test(host)) return null;
  return host;
}
