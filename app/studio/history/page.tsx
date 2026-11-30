import Link from 'next/link';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { checked, creator } from '@/lib/data';
import { draftSchema } from '@/lib/profile';
import { database, requireIdentity } from '@/lib/supabase/server';

const path = '/studio/history';
const revisionNumber = z.string().regex(/^\d{1,10}$/).transform(Number).pipe(z.number().int().min(0).max(2147483647));

export default async function History({ searchParams }: { searchParams: Promise<{ result?: string; before?: string }> }) {
  const { page } = await creator(await requireIdentity());
  const { result, before } = await searchParams;
  if (!page || page.plan !== 'pro') return <section className="inner-page"><h1>Version history</h1><p>Version history is available on Pro.</p></section>;
  const expectedRevision = page.revision;
  const handle = page.handle;
  const cursor = revisionNumber.safeParse(before);
  const query = database().from('portfolio_versions').select('revision,published_at').eq('handle', page.handle);
  if (cursor.success) query.lt('revision', cursor.data);
  const versions = checked(await query.order('revision', { ascending: false }).limit(26)) ?? [];

  async function restore(form: FormData) {
    'use server';
    const owner = await requireIdentity();
    const { page } = await creator(owner, handle);
    const selected = revisionNumber.safeParse(form.get('revision'));
    if (!page || page.plan !== 'pro' || !selected.success) redirect(path + '?result=failed');
    if (page.revision !== expectedRevision) redirect(path + '?result=conflict');
    const db = database();
    const { data: version, error: readError } = await db.from('portfolio_versions').select('draft')
      .eq('handle', page.handle).eq('revision', selected.data).maybeSingle();
    const draft = draftSchema.safeParse(version?.draft);
    if (readError || !draft.success) redirect(path + '?result=failed');
    const { data, error } = await db.from('profiles').update({ draft: draft.data, revision: expectedRevision + 1 })
      .eq('owner_id', owner).eq('handle', handle).eq('revision', expectedRevision).select('revision').maybeSingle();
    redirect(path + '?result=' + (error ? 'failed' : data ? 'restored' : 'conflict'));
  }

  return <section className="inner-page">
    <h1>Version history</h1>
    <p>Restoring a version replaces your current draft. Publish the restored draft to update your public portfolio.</p>
    {result === 'restored' && <p role="status">Version restored to your draft. <Link href="/studio">Open editor</Link></p>}
    {result === 'conflict' && <p role="alert">Your draft changed while this page was open. Review the latest draft before restoring.</p>}
    {result === 'failed' && <p role="alert">Could not restore the version.</p>}
    {!versions.length && <p className="empty">No versions recorded on this page.</p>}
    {versions.slice(0, 25).map(version => <article className="link-card" key={version.revision}>
      <h2>Version {version.revision}{version.revision === page.published_revision ? ' · Published' : ''}</h2>
      <time dateTime={version.published_at}>{new Date(version.published_at).toLocaleString('en-GB', { timeZone: 'UTC' })} UTC</time>
      <form action={restore}><input type="hidden" name="revision" value={version.revision} />
        <button className="button secondary">Restore to draft</button>
      </form>
    </article>)}
    {cursor.success && <Link href={path}>Latest versions</Link>}
    {versions.length > 25 && <Link href={path + '?before=' + versions[24].revision}>Older versions</Link>}
  </section>;
}
