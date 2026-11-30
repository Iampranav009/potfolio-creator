import { csvDocument } from '@/lib/csv';
import { exportSubscribers } from '@/lib/data';
import { identity } from '@/lib/supabase/server';

export async function GET(request: Request) {
  const headers = { 'Cache-Control': 'private, no-store' };
  const owner = await identity();
  if (!owner) return new Response(null, { status: 401, headers });
  const rows = await exportSubscribers(owner, new URL(request.url).searchParams.get('handle') ?? undefined);
  if (!rows) return new Response(null, { status: 404, headers });
  const csv = csvDocument([['Email', 'Joined (UTC)'], ...rows.map(row => [row.email, row.created_at])]);
  return new Response('\ufeff' + csv, { headers: {
    ...headers,
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition': 'attachment; filename="portfolio-subscribers.csv"',
    'X-Content-Type-Options': 'nosniff',
  } });
}
