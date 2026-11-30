import { insightRanges, readInsights } from '@/lib/insights';
import { requireIdentity } from '@/lib/supabase/server';
import { clicksPer100Views } from '@/lib/insight-rates';
import Link from 'next/link';

export default async function Insights({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const report = await readInsights(await requireIdentity(), (await searchParams).days);
  if (!report) return <section className="inner-page"><h1>Insights</h1><p>Publish your profile to start seeing views and clicks.</p></section>;
  const { range, days, totals, links, devices, referrers, browsers, countries, recommendation } = report;
  const chartMax = Math.max(1, ...days.map(row => Math.max(row.views, row.clicks)));
  return <section className="inner-page"><h1>Insights</h1>
    <nav className="link-actions" aria-label="Analytics date range">
      {insightRanges.map(days => <Link key={days} className={'button ' + (range === days ? 'primary' : 'secondary')}
        aria-current={range === days ? 'page' : undefined} href={'/studio/insights?days=' + days}>Last {days} days</Link>)}
    </nav>
    <p><a className="button secondary" href={'/studio/insights/export?days=' + range + '&handle=' + encodeURIComponent(report.handle)}>Download CSV</a></p>
    <div className="insight-grid"><div className="link-card"><p>Profile views</p><h2>{totals.views}</h2></div>
      <div className="link-card"><p>Link clicks</p><h2>{totals.clicks}</h2></div>
      <div className="link-card"><p>Clicks per 100 views</p><h2>{clicksPer100Views(totals.clicks, totals.views) ?? '—'}</h2></div>
      <div className="link-card"><p>Estimated unique browsers</p><h2>{browsers.measured_views ? browsers.unique : '—'}</h2>
        <p>{browsers.measured_views} of {totals.views} views included</p></div></div>
    {recommendation && <aside className="link-card" aria-label="Portfolio recommendation">
      <h2>Consider featuring {recommendation.title}</h2>
      <p>It received the most clicks among your active links, with {recommendation.clicks} in the selected period.</p>
      <Link href="/studio" className="button secondary">Edit portfolio</Link>
    </aside>}
    <h2>Daily activity</h2>
    {totals.views || totals.clicks ? <figure className="insights-chart">
      <figcaption><span className="insights-key views">Views</span><span className="insights-key clicks">Clicks</span></figcaption>
      <div className="insights-bars" aria-hidden="true">
        {days.map(row => <div className="insights-day" key={row.day} title={`${row.day} · ${row.views} views · ${row.clicks} clicks`}>
          <span className="views" style={{ height: `${row.views * 100 / chartMax}%` }} />
          <span className="clicks" style={{ height: `${row.clicks * 100 / chartMax}%` }} />
        </div>)}
      </div>
      <div className="insights-dates"><time>{days[0].day}</time><time>{days.at(-1)?.day}</time></div>
    </figure> : <p className="empty">No views or clicks in this period.</p>}
    <details open={range === 7}>
      <summary>View daily totals (UTC)</summary>
      <table><thead><tr><th scope="col">Date</th><th scope="col">Views</th><th scope="col">Clicks</th></tr></thead>
        <tbody>{days.map(row => <tr key={row.day}><th scope="row">{row.day}</th><td>{row.views}</td><td>{row.clicks}</td></tr>)}</tbody>
      </table>
    </details>
    <h2>Clicks by link</h2>
    {links.length ? <table><thead><tr><th scope="col">Link</th><th scope="col">Clicks</th><th scope="col">Clicks per 100 profile views</th></tr></thead>
      <tbody>{links.map(row => <tr key={row.link_id}><th scope="row">{row.title}</th><td>{row.clicks}</td><td>{row.rate ?? '—'}</td></tr>)}</tbody>
    </table> : <p className="empty">No link clicks in this period.</p>}
    <h2>Devices</h2>
    {devices.length ? <table><thead><tr><th scope="col">Device</th><th scope="col">Views</th><th scope="col">Clicks</th></tr></thead>
      <tbody>{devices.map(row => <tr key={row.device}><th scope="row">{row.device[0].toUpperCase() + row.device.slice(1)}</th><td>{row.views}</td><td>{row.clicks}</td></tr>)}</tbody>
    </table> : <p className="empty">No device activity in this period.</p>}
    <h2>Top traffic sources</h2>
    {referrers.length ? <table><thead><tr><th scope="col">Source</th><th scope="col">Views</th></tr></thead>
      <tbody>{referrers.map(row => <tr key={row.source}><th scope="row">{row.source}</th><td>{row.views}</td></tr>)}</tbody>
    </table> : <p className="empty">No traffic sources in this period.</p>}
    <h2>Countries</h2>
    {countries.length ? <table><thead><tr><th scope="col">Country</th><th scope="col">Views</th><th scope="col">Clicks</th></tr></thead>
      <tbody>{countries.map(row => <tr key={row.country_code ?? 'unknown'}><th scope="row">{row.name}</th><td>{row.views}</td><td>{row.clicks}</td></tr>)}</tbody>
    </table> : <p className="empty">No country activity in this period.</p>}
  </section>;
}
