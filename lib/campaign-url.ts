export const campaignFields = [
  ['utm_source', 'Source'],
  ['utm_medium', 'Medium'],
  ['utm_campaign', 'Campaign'],
  ['utm_content', 'Content'],
  ['utm_term', 'Term'],
] as const;

export function campaignDestination(value: string) {
  const url = URL.parse(value);
  return url && ['https:', 'http:'].includes(url.protocol) ? url : null;
}

export function taggedCampaignUrl(value: string, field: typeof campaignFields[number][0], input: string) {
  const url = campaignDestination(value);
  if (!url) return null;
  if (input.trim()) url.searchParams.set(field, input.trim());
  else url.searchParams.delete(field);
  return url.href.length <= 2048 ? url.href : null;
}
