import { checked, creator, creatorPublication } from './data';
import { database } from './supabase/server';
import { featuredLinkRecommendation } from './insight-recommendations';
import { hasDestination, isBlockActive } from './profile';
import { clicksPer100Views } from './insight-rates';

export const insightRanges = [7, 30, 90] as const;
const dayMs = 86_400_000;
const countryNames = new Intl.DisplayNames(['en'], { type: 'region', fallback: 'code' });
type Report = {
  days: { day: string; views: number; clicks: number }[];
  links: { link_id: string; clicks: number }[];
};

export async function readInsights(owner: string, requested: string | undefined, handle?: string) {
  const { page } = await creator(owner, handle);
  if (!page || page.published_revision === null) return null;
  const range = insightRanges.find(days => String(days) === requested) ?? 30;
  const today = Math.floor(Date.now() / dayMs) * dayMs;
  const firstDay = today - (range - 1) * dayMs;
  const db = database();
  const period = { profile_handle: page.handle, since: new Date(firstDay).toISOString(), until_time: new Date(today + dayMs).toISOString() };
  const [counts, deviceCounts, referrerCounts, browserCounts, countryCounts, document] = await Promise.all([
    db.rpc('portfolio_insights_daily', period),
    db.rpc('portfolio_insights_devices', period),
    db.rpc('portfolio_insights_referrers', period),
    db.rpc('portfolio_insights_browsers', period),
    db.rpc('portfolio_insights_countries', period),
    creatorPublication(page.handle, page.published_revision),
  ]);
  const report = checked(counts) as Report;
  const labels = new Map(document?.links.map(link => [link.id, link.title]));
  const totals = report.days.reduce((sum, row) => ({ views: sum.views + row.views, clicks: sum.clicks + row.clicks }), { views: 0, clicks: 0 });
  const links = report.links.map(row => ({ ...row, title: labels.get(row.link_id) ?? 'Previously published link',
    rate: clicksPer100Views(row.clicks, totals.views) }));
  const activity = new Map(report.days.map(row => [row.day, row]));
  const days = Array.from({ length: range }, (_, index) => {
    const day = new Date(firstDay + index * dayMs).toISOString().slice(0, 10);
    return activity.get(day) ?? { day, views: 0, clicks: 0 };
  });
  const devices = checked(deviceCounts) as { device: string; views: number; clicks: number }[];
  const referrers = (checked(referrerCounts) as { referrer_host: string | null; views: number }[])
    .map(row => ({ source: row.referrer_host ?? 'Direct or unknown', views: row.views }));
  const browsers = checked(browserCounts) as { unique: number; measured_views: number };
  const countries = (checked(countryCounts) as { country_code: string | null; views: number; clicks: number }[])
    .map(row => ({ ...row, name: row.country_code ? countryNames.of(row.country_code) ?? row.country_code : 'Unknown' }));
  const eligibleLinks = document?.links.filter(link => hasDestination(link) && isBlockActive(link)) ?? [];
  const recommendation = page.suspended ? null : featuredLinkRecommendation(eligibleLinks, document?.featured ?? null, report.links);
  return { handle: page.handle, range, days, totals, links, devices, referrers, browsers, countries, recommendation };
}
