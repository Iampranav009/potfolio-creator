import type { InquiryAnswer } from '@/lib/inquiry-fields';
import { csvDocument } from '@/lib/csv';
import { exportEnquiries } from '@/lib/data';
import { identity } from '@/lib/supabase/server';
import { enquiryStatuses, isEnquiryStatus } from '@/lib/enquiry-status';

export async function GET(request: Request) {
  const headers = { 'Cache-Control': 'private, no-store' };
  const owner = await identity();
  if (!owner) return new Response(null, { status: 401, headers });
  const rows = await exportEnquiries(owner, new URL(request.url).searchParams.get('handle') ?? undefined);
  if (!rows) return new Response(null, { status: 404, headers });

  const questions = new Map<string, string>();
  for (const row of rows) for (const answer of (row.answers ?? []) as InquiryAnswer[])
    questions.set(answer.id + ':' + answer.label, answer.label);
  const csv = csvDocument([
    ['Received (UTC)', 'Name', 'Email', 'Phone', 'Message', 'Service needed', 'Project budget', 'Status', ...questions.values()],
    ...rows.map(row => [row.created_at, row.name ?? '', row.email ?? '', row.phone ?? '', row.message, row.service ?? '', row.budget ?? '',
      isEnquiryStatus(row.status) ? enquiryStatuses[row.status] : '',
      ...[...questions.keys()].map(key => {
        const answer = ((row.answers ?? []) as InquiryAnswer[]).find(a => a.id + ':' + a.label === key);
        return Array.isArray(answer?.value) ? answer.value.join(', ') : answer?.value ?? '';
      })]),
  ]);
  return new Response('\ufeff' + csv, { headers: {
    ...headers,
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition': 'attachment; filename="portfolio-enquiries.csv"',
    'X-Content-Type-Options': 'nosniff',
  } });
}
