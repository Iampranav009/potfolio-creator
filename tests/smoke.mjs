import assert from 'node:assert/strict';

const [site, handle, linkId, destination] = process.argv.slice(2);
assert.ok(site && handle && linkId && destination,
  'Usage: node tests/smoke.mjs <site> <published-test-handle> <link-uuid> <link-destination|--pdf>');
assert.match(handle, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
assert.match(linkId, /^[0-9a-f-]{36}$/i);

const options = {
  redirect: 'manual',
  headers: { Cookie: 'portfolio_analytics=off' },
  signal: AbortSignal.timeout(15000),
};
const visit = new URL(`/api/visit/${handle}`, site);
const link = new URL(visit);
link.searchParams.set('link', linkId);

const [page, view, click, invalid] = await Promise.all([
  fetch(new URL(`/u/${handle}`, site), options),
  fetch(visit, { ...options, method: 'POST', headers: { ...options.headers, 'Sec-Fetch-Site': 'same-origin' } }),
  fetch(link, options),
  fetch(new URL('?link=invalid', visit), options),
]);

assert.equal(page.status, 200, 'Published profile should load');
assert.ok((await page.text()).includes(link.pathname + link.search), 'Profile should render the expected tracked link');
assert.equal(view.status, 204, 'Opted-out views should still return success');
if (destination === '--pdf') {
  assert.equal(click.status, 200, 'An uploaded résumé should download');
  assert.equal(click.headers.get('content-type'), 'application/pdf');
  assert.match(click.headers.get('content-disposition') ?? '', /^attachment;/);
  assert.equal(Buffer.from(await click.arrayBuffer()).subarray(0, 5).toString(), '%PDF-');
} else {
  assert.equal(click.status, 302, 'Opted-out clicks should still redirect');
  assert.equal(click.headers.get('location'), new URL(destination).href, 'Redirect destination should match the published link');
}
assert.equal(invalid.status, 404, 'Malformed link IDs should return 404');
console.log('Published profile, opt-out responses, and link routing passed.');
