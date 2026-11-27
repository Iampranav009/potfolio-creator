export function featuredLinkRecommendation(
  eligibleLinks: readonly { id: string; title: string }[],
  featured: string | null,
  counts: readonly { link_id: string; clicks: number }[],
) {
  const clicks = new Map(counts.map(row => [row.link_id, row.clicks]));
  const active = eligibleLinks
    .map(link => ({ id: link.id, title: link.title, clicks: clicks.get(link.id) ?? 0 }))
    .sort((a, b) => b.clicks - a.clicks);
  const [leader, runnerUp] = active;
  if (!leader || leader.id === featured || leader.clicks < 10) return null;
  if (leader.clicks - (runnerUp?.clicks ?? 0) < 5) return null;
  return leader;
}
