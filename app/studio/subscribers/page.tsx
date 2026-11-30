import { checked, creator } from '@/lib/data';
import { database, requireIdentity } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { z } from 'zod';

const path = '/studio/subscribers';
const emailSchema = z.string().trim().toLowerCase().max(254).pipe(z.email());

export default async function Subscribers({ searchParams }: { searchParams: Promise<{ email?: string; result?: string }> }) {
  const { page } = await creator(await requireIdentity());
  const handle = page?.handle;
  const { email, result } = await searchParams;
  const search = emailSchema.safeParse(email);
  const query = page ? database().from('portfolio_subscribers').select('email,created_at')
    .eq('handle', page.handle).is('unsubscribed_at', null) : null;
  if (query && search.success) query.eq('email', search.data);
  const subscribers = query && (email === undefined || search.success)
    ? checked(await query.order('created_at', { ascending: false }).order('email').limit(25)) ?? [] : [];

  async function unsubscribe(form: FormData) {
    'use server';
    const { page } = await creator(await requireIdentity(), handle);
    const target = emailSchema.safeParse(form.get('email'));
    if (!page || !target.success) redirect(path + '?result=failed');
    const { error } = await database().from('portfolio_subscribers').update({ unsubscribed_at: new Date().toISOString() })
      .eq('handle', page.handle).eq('email', target.data).is('unsubscribed_at', null);
    redirect(path + (error ? '?result=failed' : '?result=unsubscribed'));
  }

  return <section className="inner-page">
    <h1>Subscribers</h1>
    <p>Enable email signups in the editor and publish to start collecting subscribers.</p>
    {result === 'unsubscribed' && <p role="status">The address is no longer included in subscriber exports.</p>}
    {result === 'failed' && <p role="alert">Could not unsubscribe the address. Try again.</p>}
    {page && <>
      <a className="button secondary" href={'/studio/subscribers/export?handle=' + encodeURIComponent(page.handle)} download>Download all subscribers CSV</a>
      <form method="get" action={path}>
        <label>Find by email<input type="email" name="email" defaultValue={email} maxLength={254} required /></label>
        <button className="button secondary">Search</button>
        {email !== undefined && <a href={path}>Clear search</a>}
      </form>
    </>}
    {subscribers.length ? <>
      <h2>{search.success ? 'Search result' : 'Recent subscribers'}</h2>
      <table><thead><tr><th scope="col">Email</th><th scope="col">Joined (UTC)</th><th scope="col">Actions</th></tr></thead>
        <tbody>{subscribers.map(row => <tr key={row.email}><td style={{ overflowWrap: 'anywhere' }}>{row.email}</td>
          <td><time dateTime={row.created_at}>{new Date(row.created_at).toISOString().slice(0, 10)}</time></td>
          <td><form action={unsubscribe}><input type="hidden" name="email" value={row.email} />
            <button className="button secondary" aria-label={`Unsubscribe ${row.email}`}>Unsubscribe</button>
          </form></td></tr>)}</tbody>
      </table>
    </> : <p className="empty">{email === undefined ? 'No active subscribers.' : 'No active subscriber matches this email.'}</p>}
  </section>;
}
