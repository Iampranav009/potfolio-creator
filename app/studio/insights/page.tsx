import { checked, creator, creatorPublication } from '@/lib/data';
import { database, requireIdentity } from '@/lib/supabase/server';

export default async function Insights() {
  const { page } = await creator(await requireIdentity());
  if (!page || page.published_revision === null) return <section className="inner-page"><h1>Insights</h1><p>Publish your profile to start seeing views and clicks.</p></section>;
  const db = database();
  const [counts, document] = await Promise.all([
    db.rpc('portfolio_insights', { profile_handle: page.handle }),
    creatorPublication(page.handle, page.published_revision),
  ]);
  const rows = checked(counts) as { link_id: string | null; total: number }[];
  const labels = new Map(document?.links.map(link => [link.id, link.title]));
  const byLink = rows.filter(row => row.link_id);
  return <section className="inner-page"><h1>Insights</h1>
    <div className="insight-grid"><div className="link-card"><p>Profile views</p><h2>{rows.find(row => !row.link_id)?.total ?? 0}</h2></div>
      <div className="link-card"><p>Link clicks</p><h2>{byLink.reduce((sum, row) => sum + row.total, 0)}</h2></div></div>
    <h2>Clicks by link</h2>
    {byLink.length === 0 && <p className="empty">No link clicks yet.</p>}
    {byLink.map(row => <div className="ops-row" key={row.link_id}><span>{labels.get(row.link_id!) ?? 'Previously published link'}</span><strong>{row.total}</strong></div>)}
  </section>;
}
