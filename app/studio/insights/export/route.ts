import { csvDocument } from '@/lib/csv';
import { readInsights } from '@/lib/insights';
import { identity } from '@/lib/supabase/server';

export async function GET(request: Request) {
  const headers = { 'Cache-Control': 'private, no-store' };
  const owner = await identity();
  if (!owner) return new Response(null, { status: 401, headers });
  const params = new URL(request.url).searchParams;
  const report = await readInsights(owner, params.get('days') ?? undefined, params.get('handle') ?? undefined);
  if (!report) return new Response(null, { status: 404, headers });
  const csv = csvDocument([
    ['Row type', 'Date (UTC)', 'Link ID', 'Link title', 'Views', 'Clicks', 'Device', 'Traffic source', 'Estimated unique browsers', 'Country', 'Clicks per 100 profile views'],
    ...report.days.map(row => ['Daily total', row.day, '', '', String(row.views), String(row.clicks), '', '', '', '']),
    ...report.links.map(row => ['Link total', '', row.link_id, row.title, '', String(row.clicks), '', '', '', '', row.rate ?? '']),
    ...report.devices.map(row => ['Device total', '', '', '', String(row.views), String(row.clicks), row.device, '', '', '']),
    ...report.referrers.map(row => ['Top traffic source', '', '', '', String(row.views), '', '', row.source, '', '']),
    ...report.countries.map(row => ['Country total', '', '', '', String(row.views), String(row.clicks), '', '', '', row.name]),
    ['Browser estimate (measured views)', '', '', '', String(report.browsers.measured_views), '', '', '',
      report.browsers.measured_views ? String(report.browsers.unique) : '', ''],
  ].map(row => row.length === 10 ? [...row, ''] : row));
  return new Response('\ufeff' + csv, { headers: {
    ...headers,
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition': `attachment; filename="portfolio-insights-${report.range}-days.csv"`,
    'X-Content-Type-Options': 'nosniff',
  } });
}
