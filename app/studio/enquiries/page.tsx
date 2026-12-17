import type { InquiryAnswer } from '@/lib/inquiry-fields';
import { checked, creator } from '@/lib/data';
import { database, requireIdentity } from '@/lib/supabase/server';
import { enquiryStatuses, isEnquiryStatus } from '@/lib/enquiry-status';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { z } from 'zod';

export default async function Enquiries({ searchParams }: { searchParams: Promise<{ status?: string; page?: string; result?: string }> }) {
  const { page } = await creator(await requireIdentity());
  const handle = page?.handle;
  const filters = await searchParams;
  const status = isEnquiryStatus(filters.status) ? filters.status : null;
  const requestedPage = Number(filters.page);
  const pageNumber = Number.isSafeInteger(requestedPage) && requestedPage > 0 && requestedPage <= 1_000_000 ? requestedPage : 1;
  const pageSize = 25;
  const offset = (pageNumber - 1) * pageSize;
  const inboxPath = '/studio/enquiries';
  const inboxUrl = (filter: string | null, number = 1) => `${inboxPath}?${new URLSearchParams({ ...(filter ? { status: filter } : {}), page: String(number) })}`;
  const returnTo = inboxUrl(status, pageNumber);
  let enquiries: { id: string; name: string | null; email: string | null; phone: string | null; message: string; created_at: string;
    answers: InquiryAnswer[]; budget: string | null; service: string | null; status: string }[] = [];
  if (page) {
    const query = database().from('portfolio_enquiries').select('id,name,email,phone,answers,message,created_at,budget,service,status').eq('handle', page.handle);
    if (status) query.eq('status', status);
    enquiries = checked(await query.order('created_at', { ascending: false }).order('id', { ascending: false }).range(offset, offset + pageSize)) ?? [];
  }

  async function updateStatus(form: FormData) {
    'use server';
    const { page } = await creator(await requireIdentity(), handle);
    const id = z.uuid().safeParse(form.get('id'));
    const next = form.get('status');
    if (!page || !id.success || !isEnquiryStatus(next)) redirect(returnTo + '&result=failed');
    const { data, error } = await database().from('portfolio_enquiries').update({ status: next })
      .eq('id', id.data).eq('handle', page.handle).select('id').maybeSingle();
    redirect(returnTo + (data && !error ? '&result=saved' : '&result=failed'));
  }

  return <section className="inner-page">
    <h1>Enquiries</h1>
    <p>Enable enquiries in Studio and publish to add a contact form to your profile.</p>
    {page && <>
      <nav className="link-actions" aria-label="Filter enquiries by status">
        <Link href={inboxUrl(null)} aria-current={status === null ? 'page' : undefined}>All</Link>
        {Object.entries(enquiryStatuses).map(([key, label]) => <Link key={key} href={inboxUrl(key)} aria-current={status === key ? 'page' : undefined}>{label}</Link>)}
      </nav>
      <a className="button secondary" href={'/studio/enquiries/export?handle=' + encodeURIComponent(page.handle)} download>Download all enquiries (.csv)</a>
    </>}
    {filters.result === 'saved' && <p role="status">Enquiry status updated.</p>}
    {filters.result === 'failed' && <p role="alert">Could not update the enquiry status. Try again.</p>}
    {!enquiries.length && <p className="empty">{status || pageNumber > 1 ? 'No enquiries on this page.' : 'No enquiries yet.'}</p>}
    {enquiries.slice(0, pageSize).map(item => <article className="link-card" key={item.id}>
      <h2>{item.name || 'Visitor'}</h2>
      <time dateTime={item.created_at}>{new Date(item.created_at).toLocaleDateString('en-GB', { timeZone: 'UTC' })}</time>
      {item.answers?.length ? <dl className="enquiry-answers">{item.answers.map(answer => <div key={answer.id}>
        <dt>{answer.label}</dt><dd style={{ whiteSpace: 'pre-wrap' }}>{Array.isArray(answer.value) ? answer.value.join(', ') : answer.value || '—'}</dd>
      </div>)}</dl> : <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{item.message}</p>}
      {!item.answers?.length && (item.service || item.budget) && <dl>
        {item.service && <><dt>Service needed</dt><dd>{item.service}</dd></>}
        {item.budget && <><dt>Project budget</dt><dd>{item.budget}</dd></>}
      </dl>}
      {item.email && <a href={'mailto:' + encodeURIComponent(item.email)}>{item.email}</a>}
      {item.phone && <p><a href={'tel:' + item.phone}>{item.phone}</a></p>}
      <form action={updateStatus}>
        <input name="id" type="hidden" value={item.id} />
        <label>Status<select name="status" defaultValue={item.status}>
          {Object.entries(enquiryStatuses).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select></label>
        <button className="button secondary">Save status</button>
      </form>
    </article>)}
    {(pageNumber > 1 || enquiries.length > pageSize) && <nav className="link-actions" aria-label="Enquiry pages">
      {pageNumber > 1 && <Link href={inboxUrl(status, pageNumber - 1)}>Previous page</Link>}
      {enquiries.length > pageSize && <Link href={inboxUrl(status, pageNumber + 1)}>Next page</Link>}
    </nav>}
  </section>;
}
