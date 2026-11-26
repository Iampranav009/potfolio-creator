import assert from 'node:assert/strict';
import { test } from 'node:test';
import { contrast, draftSchema, handleSchema, profileAppearance, snapshot, starter } from '../lib/profile.ts';

const featured = '00000000-0000-4000-8000-000000000001';
const second = '00000000-0000-4000-8000-000000000002';

test('a publish snapshot omits hidden links and clears a hidden CTA', () => {
  const draft = starter('  Sample Creator  ');
  draft.links = [
    { id: featured, title: 'Hidden', url: '', visible: false },
    { id: second, title: 'Portfolio', url: 'https://example.com', visible: true },
  ];
  draft.featured = featured;
  const document = snapshot(draft);
  assert.equal(document.name, 'Sample Creator');
  assert.deepEqual(document.links.map(link => link.id), [second]);
  assert.equal(document.featured, null);
  assert.equal(draft.links.length, 2);
});

test('drafts can hold incomplete links, but publish rejects them and non-HTTP destinations', () => {
  const draft = starter('Creator');
  draft.links = [{ id: featured, title: 'Portfolio', url: '', visible: true }];
  assert.equal(draftSchema.safeParse(draft).success, true);
  assert.throws(() => snapshot(draft), /valid HTTP or HTTPS/);
  draft.links[0].url = 'javascript:alert(1)';
  assert.throws(() => snapshot(draft), /valid HTTP or HTTPS/);
});

test('handles are canonical and contrast estimates meet known endpoints', () => {
  for (const handle of ['AAa', '..', '-hello', 'hello--there', 'hello/world']) {
    assert.equal(handleSchema.safeParse(handle).success, false);
  }
  assert.equal(handleSchema.safeParse('hello-there').success, true);
  assert.equal(contrast('#ffffff', '#000000'), 21);
  assert.equal(contrast('#ffffff', '#ffffff'), 1);
});

test('publishing retains the banner, name font, gradient, and visible link icon', () => {
  const draft = starter('Creator');
  assert.equal(profileAppearance(draft).style['--profile-fill'], draft.design.background);
  draft.banner = featured + '/' + second + '.webp';
  draft.nameFont = 'classic';
  draft.design.gradient = 'lilac';
  draft.links = [{ id: featured, title: 'YouTube', url: 'https://youtube.com', visible: true, icon: 'youtube', iconColor: 'brand' }];
  const document = snapshot(draft);
  assert.equal(document.banner, draft.banner);
  assert.deepEqual(document.links, draft.links);
  assert.match(profileAppearance(document).style['--profile-name-font'], /Instrument Serif/);
  assert.match(profileAppearance(document).style['--profile-fill'], /^linear-gradient/);
  assert.equal(draftSchema.safeParse({ ...draft, banner: 'https://example.com/banner.png' }).success, false);
});
