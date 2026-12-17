import assert from 'node:assert/strict';
import { test } from 'node:test';
import { csvDocument } from '../lib/csv.ts';
import { taggedCampaignUrl } from '../lib/campaign-url.ts';
import { analyticsDevice } from '../lib/analytics-device.ts';
import { clicksPer100Views } from '../lib/insight-rates.ts';

test('click rate uses profile views, includes repeat clicks, and handles zero views', () => {
  assert.equal(clicksPer100Views(1, 3), '33.3');
  assert.equal(clicksPer100Views(3, 2), '150.0');
  assert.equal(clicksPer100Views(0, 5), '0.0');
  assert.equal(clicksPer100Views(1, 0), null);
});
import { analyticsReferrer } from '../lib/analytics-referrer.ts';
import { featuredLinkRecommendation } from '../lib/insight-recommendations.ts';

test('referral analytics stores only an external hostname', () => {
  const site = 'https://portfolio.example/api/visit/creator';
  assert.equal(analyticsReferrer('https://www.Example.com:8443/private?token=test#secret', site), 'example.com');
  for (const referrer of ['https://www.portfolio.example/path', 'https://127.0.0.1/', 'file:///tmp/test', 'https://user:pass@example.com/', '', null]) {
    assert.equal(analyticsReferrer(referrer, site), null);
  }
});

test('analytics derives only coarse device categories', () => {
  assert.equal(analyticsDevice('Mozilla/5.0 (Linux; Android 13; Pixel 7) Mobile'), 'mobile');
  assert.equal(analyticsDevice('Mozilla/5.0 (Linux; Android 13; Tab) Chrome'), 'tablet');
  assert.equal(analyticsDevice('Mozilla/5.0 (iPad; CPU OS 17_0) Mobile'), 'tablet');
  assert.equal(analyticsDevice('Mozilla/5.0 (Windows NT 10.0; Win64)'), 'desktop');
  assert.equal(analyticsDevice('Mozilla/5.0 (Linux; Android 13) Googlebot'), 'unknown');
  assert.equal(analyticsDevice(null), 'unknown');
});

test('campaign tags preserve other query values and the destination fragment', () => {
  const tagged = taggedCampaignUrl('https://example.com/?id=7&utm_source=old#section', 'utm_source', ' Website launch ');
  const url = new URL(tagged);
  assert.equal(url.searchParams.get('utm_source'), 'Website launch');
  assert.equal(url.searchParams.get('id'), '7');
  assert.equal(url.hash, '#section');
  assert.equal(taggedCampaignUrl(tagged, 'utm_source', ''), 'https://example.com/?id=7#section');
  assert.equal(taggedCampaignUrl('javascript:alert(1)', 'utm_source', 'bad'), null);
});
import { sendEnquiryEmail } from '../lib/enquiry-email.ts';

test('enquiry email links to Studio and reports provider failures', async () => {
  const config = { key: 'test-key', from: 'alerts@example.com', site: 'https://portfolio.example' };
  await sendEnquiryEmail(config, 'creator@example.com', async (url, request) => {
    assert.equal(url, 'https://api.resend.com/emails');
    assert.equal(request.headers.Authorization, 'Bearer test-key');
    const payload = JSON.parse(request.body);
    assert.deepEqual(payload.to, ['creator@example.com']);
    assert.match(payload.text, /https:\/\/portfolio\.example\/studio\/enquiries$/);
    return new Response(null, { status: 200 });
  });
  await assert.rejects(sendEnquiryEmail(config, 'creator@example.com',
    async () => new Response(null, { status: 503 })), /HTTP 503/);
});

test('CSV preserves quotes and line breaks and neutralizes spreadsheet formulas', () => {
  assert.equal(csvDocument([['a,b', 'a"b', 'first\nsecond']]), '"a,b","a""b","first\nsecond"\r\n');
  assert.equal(csvDocument([[' =1+1', '+2', '@SUM(1)', '＝3']]), '"\' =1+1","\'+2","\'@SUM(1)","\'＝3"\r\n');
});
import { applyPortfolioTemplate, contrast, draftSchema, handleSchema, identityProfileUrl, isBlockActive, profileAppearance, profileIdentityUrls, profileSearchPreview, snapshot, starter, videoPlayerUrl } from '../lib/profile.ts';

const featured = '00000000-0000-4000-8000-000000000001';
const second = '00000000-0000-4000-8000-000000000002';

test('publishing preserves a dedicated sharing image independently of the banner', () => {
  const draft = starter('Creator');
  draft.shareImage = `${featured}/${second}.png`;
  assert.equal(snapshot(draft).shareImage, draft.shareImage);
  assert.equal(snapshot(draft).banner, undefined);
  assert.equal(draftSchema.safeParse({ ...draft, shareImage: 'https://example.com/image.png' }).success, false);
});

test('Agency template applies its layout and preserves existing portfolio content', () => {
  const draft = starter('Studio');
  draft.links = [{ id: featured, title: 'First project', url: 'https://example.com/project', visible: true }];
  draft.featured = featured;
  const styled = applyPortfolioTemplate(draft, 'agency', () => assert.fail('Existing blocks should be kept'));
  assert.deepEqual(styled.links, draft.links);
  assert.equal(snapshot(styled).featured, featured);
  assert.equal(styled.contentLayout, 'grid');
  assert.equal(styled.design.gradient, 'midnight');
  const seeded = applyPortfolioTemplate(starter('Studio'), 'agency', () => crypto.randomUUID());
  assert.deepEqual(seeded.links.map(link => link.title), ['Case studies', 'Services', 'Client testimonials', 'Start a project']);
});

test('recommendations require a clear active leader and skip the already featured link', () => {
  const draft = starter('Creator');
  draft.featured = featured;
  draft.links = [
    { id: featured, title: 'Featured work', url: 'https://example.com/work', visible: true },
    { id: second, title: 'New project', url: 'https://example.com/project', visible: true },
  ];
  const counts = [{ link_id: featured, clicks: 8 }, { link_id: second, clicks: 15 }, { link_id: 'retired', clicks: 100 }];
  assert.equal(featuredLinkRecommendation(draft.links, featured, counts)?.id, second);
  assert.equal(featuredLinkRecommendation(draft.links, featured, [{ link_id: second, clicks: 9 }]), null);
  assert.equal(featuredLinkRecommendation(draft.links, featured, [{ link_id: second, clicks: 15 }, { link_id: featured, clicks: 14 }]), null);
  assert.equal(featuredLinkRecommendation(draft.links, second, counts), null);
  assert.equal(featuredLinkRecommendation(draft.links.slice(0, 1), featured, counts), null);
});

test('testimonials require a quote and allow only HTTP sources', () => {
  const draft = starter('Creator');
  const quote = { id: featured, kind: 'testimonial', title: 'Client', description: '', url: '', visible: true };
  draft.links = [quote];
  assert.throws(() => snapshot(draft), /Add a quote/);
  quote.description = 'Excellent work.';
  assert.deepEqual(snapshot(draft).links, [quote]);
  quote.url = 'javascript:alert(1)';
  assert.throws(() => snapshot(draft), /testimonial source/);
});

test('archived blocks stay in drafts and never publish or serve as a featured link', () => {
  const draft = starter('Creator');
  const block = { id: featured, title: 'Old project', url: '', visible: true, archived: true };
  draft.links = [block];
  draft.featured = block.id;
  assert.equal(isBlockActive(block), false);
  assert.deepEqual(snapshot(draft).links, []);
  assert.equal(snapshot(draft).featured, null);
  assert.equal(draftSchema.parse(draft).links[0].id, featured);
});

test('résumé blocks require a public web URL and preserve the tracking ID', () => {
  const draft = starter('Creator');
  const block = { id: featured, kind: 'resume', title: 'Download résumé', url: 'file:///resume.pdf', visible: true };
  draft.links = [block];
  assert.throws(() => snapshot(draft), /valid HTTP or HTTPS résumé URL/);
  block.url = 'https://example.com/resume.pdf';
  draft.featured = block.id;
  const published = snapshot(draft);
  assert.deepEqual(published.links, [block]);
  assert.equal(published.featured, block.id);
});

test('an uploaded résumé takes precedence and only publishes on a résumé block', () => {
  const draft = starter('Creator');
  const resumeFile = `${featured}/${second}.pdf`;
  draft.links = [{ id: featured, kind: 'resume', title: 'Résumé', url: '', resumeFile, visible: true }];
  assert.equal(snapshot(draft).links[0].resumeFile, resumeFile);
  draft.links[0].url = 'https://example.com/resume.pdf';
  assert.equal(snapshot(draft).links[0].url, '');
  draft.links[0].kind = 'link';
  assert.equal(snapshot(draft).links[0].resumeFile, undefined);
});

test('content layout survives publishing and remains optional for older profiles', () => {
  const draft = starter('Creator');
  assert.equal(snapshot({ ...draft, contentLayout: 'grid' }).contentLayout, 'grid');
  assert.equal(snapshot(draft).contentLayout, undefined);
});

test('published search settings override defaults and keep the indexing preference', () => {
  const draft = { ...starter('Creator'), bio: 'My work', searchTitle: '  Selected work  ', searchDescription: ' ', noIndex: true };
  const published = snapshot(draft);
  assert.deepEqual(profileSearchPreview(published), { title: 'Selected work', description: 'My work' });
  assert.equal(published.noIndex, true);
  assert.equal(profileSearchPreview(starter('Creator')).title, 'Creator | Foliolynk');
});

test('creator identity SEO connects explicit socials and recognized profile links', () => {
  const draft = starter('Creator');
  draft.socials = [{ label: 'LinkedIn', url: 'https://www.linkedin.com/in/creator-name?trk=profile' }];
  draft.links = [
    { id: crypto.randomUUID(), title: 'Instagram', url: 'https://instagram.com/creator.name/', visible: true },
    { id: crypto.randomUUID(), title: 'Instagram post', url: 'https://instagram.com/p/abc123/', visible: true },
    { id: crypto.randomUUID(), title: 'Website', url: 'https://example.com', visible: true },
  ];
  assert.deepEqual(profileIdentityUrls(draft), [
    'https://www.linkedin.com/in/creator-name?trk=profile',
    'https://instagram.com/creator.name/',
  ]);
  assert.equal(identityProfileUrl('https://youtube.com/@creator/videos'), 'https://youtube.com/@creator/videos');
  assert.equal(identityProfileUrl('https://instagram.com/reel/abc123'), null);
});

test('scheduling includes the start and excludes the end without dropping future blocks at publish', () => {
  const draft = starter('Creator');
  const block = {
    id: featured, title: 'Launch', url: 'https://example.com', visible: true,
    startsAt: '2030-01-01T00:00:00Z', endsAt: '2030-02-01T00:00:00Z',
  };
  draft.links = [block];
  assert.equal(isBlockActive(block, Date.parse(block.startsAt) - 1), false);
  assert.equal(isBlockActive(block, Date.parse(block.startsAt)), true);
  assert.equal(isBlockActive(block, Date.parse(block.endsAt)), false);
  assert.deepEqual(snapshot(draft).links, [block]);
  assert.throws(() => snapshot({ ...draft, links: [{ ...block, endsAt: block.startsAt }] }), /end after/);
});

test('WhatsApp blocks publish an encoded chat link using the configured number', () => {
  const draft = starter('Creator');
  draft.links = [{ id: featured, kind: 'whatsapp', title: 'Enquire', url: 'https://example.com', visible: true }];
  assert.throws(() => snapshot(draft), /country code/);
  draft.links[0].whatsappNumber = '+91 (98765) 43210';
  draft.links[0].whatsappMessage = 'Hi! Can we talk?';
  const block = snapshot(draft).links[0];
  const url = new URL(block.url);
  assert.equal(url.origin + url.pathname, 'https://wa.me/919876543210');
  assert.equal(url.searchParams.get('text'), 'Hi! Can we talk?');
  assert.equal(block.whatsappNumber, undefined);
});

test('availability and service pricing survive publishing with a tracked destination', () => {
  const draft = starter('Creator');
  draft.availability = 'limited';
  draft.featured = featured;
  draft.links = [{ id: featured, kind: 'service', title: 'Design consultation', url: '', visible: true, priceLabel: 'From ₹5,000' }];
  assert.throws(() => snapshot(draft), /valid HTTP or HTTPS/);
  draft.links[0].url = 'https://example.com/book';
  const published = snapshot(draft);
  assert.equal(published.availability, 'limited');
  assert.equal(published.links[0].priceLabel, 'From ₹5,000');
  assert.equal(published.featured, featured);
});

test('starter templates seed empty drafts and preserve existing blocks', () => {
  const ids = [featured, second, '00000000-0000-4000-8000-000000000003'];
  const draft = applyPortfolioTemplate(starter('Creator'), 'developer', () => ids.shift());
  assert.deepEqual(snapshot(draft).links.map(block => block.title), ['Selected projects', 'Open source', 'Contact']);
  const updated = applyPortfolioTemplate(draft, 'photographer', () => assert.fail('Existing blocks must be reused'));
  assert.deepEqual(updated.links, draft.links);
  assert.notEqual(updated.design.background, draft.design.background);
});

test('video embeds use known player origins and preserve Vimeo unlisted hashes', () => {
  assert.equal(videoPlayerUrl('https://youtu.be/M7lc1UVf-VE?autoplay=1'), 'https://www.youtube.com/embed/M7lc1UVf-VE');
  assert.equal(videoPlayerUrl('https://vimeo.com/76979871/123abc'), 'https://player.vimeo.com/video/76979871?h=123abc');
  assert.equal(videoPlayerUrl('https://youtube.com.example.com/watch?v=M7lc1UVf-VE'), null);
  assert.equal(videoPlayerUrl('https://player.vimeo.com/video/76979871?h=invalid'), null);
  const draft = starter('Creator');
  draft.links = [{ id: featured, kind: 'video', title: 'Reel', url: 'https://example.com', visible: true }];
  assert.throws(() => snapshot(draft), /YouTube or Vimeo/);
  draft.links[0].url = 'https://www.youtube.com/watch?v=M7lc1UVf-VE';
  assert.deepEqual(snapshot(draft).links, draft.links);
});

test('image blocks require an upload and snapshots omit images from text blocks', () => {
  const draft = starter('Creator');
  const image = featured + '/' + second + '.webp';
  draft.links = [{ id: featured, kind: 'image', title: 'Work sample', url: '', visible: true }];
  assert.throws(() => snapshot(draft), /Upload a file/);
  draft.links[0].image = image;
  draft.links[0].imageAlt = 'A work sample';
  assert.deepEqual(snapshot(draft).links, draft.links);
  draft.links[0].kind = 'text';
  draft.links[0].description = 'About my work';
  assert.equal(snapshot(draft).links[0].image, undefined);
});

test('text blocks require body text and publish without destinations', () => {
  const draft = starter('Creator');
  draft.links = [{ id: featured, kind: 'text', title: 'About', description: ' ', url: '', visible: true }];
  draft.featured = featured;
  assert.throws(() => snapshot(draft), /body text/);
  draft.links[0].description = 'Available for freelance projects.';
  assert.deepEqual(snapshot(draft).links, draft.links);
  assert.equal(snapshot(draft).featured, null);
});

test('section headings and project cards publish in order and only projects can be featured', () => {
  const draft = starter('Creator');
  draft.links = [
    { id: featured, title: 'Selected work', url: '', visible: true, kind: 'heading' },
    { id: second, title: 'Project', url: 'https://example.com', visible: true, kind: 'project', description: 'A case study' },
  ];
  draft.featured = featured;
  assert.deepEqual(snapshot(draft).links, draft.links);
  assert.equal(snapshot(draft).featured, null);
  draft.featured = second;
  assert.equal(snapshot(draft).featured, second);
});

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

test('custom gradients and social images survive publishing', () => {
  const draft = starter('Gradient designer');
  const image = '00000000-0000-0000-0000-000000000001/00000000-0000-0000-0000-000000000002.webp';
  draft.design.gradient = 'custom';
  draft.design.customGradient = { from: '#f0ddff', to: '#d2ffe9' };
  draft.socials = [{ label: 'Instagram', url: 'https://www.instagram.com/example/', image }];
  const published = snapshot(draft);
  assert.equal(published.socials[0].image, image);
  assert.deepEqual(published.design.customGradient, draft.design.customGradient);
  assert.equal(profileAppearance(published).style['--profile-fill'], 'linear-gradient(155deg,#f0ddff,#d2ffe9)');
});

test('published contact form retains choices and required fields', () => {
  const draft = { ...starter('Studio'), enquiriesEnabled: true, enquiryRequirePhone: true,
    enquiryOptionalName: true, enquiryOptionalEmail: false, enquiryAskService: true, enquiryOptions: ['Design', 'Consulting'] };
  const published = snapshot(draft);
  assert.deepEqual(published.enquiryOptions, draft.enquiryOptions);
  assert.equal(published.enquiryRequirePhone, true);
  assert.equal(published.enquiryOptionalName, true);
  assert.equal(snapshot({ ...draft, enquiriesEnabled: false }).enquiriesEnabled, false);
  assert.equal(draftSchema.safeParse({ ...draft, enquiryOptions: [' '] }).success, false);
});

test('custom inquiry fields survive publishing and reject missing choice options', () => {
  const draft = { ...starter('Form builder'), inquiryFields: [
    { id: 'name', label: 'Your full name', type: 'text', required: true },
    { id: 'email', label: 'Work email', type: 'email', required: false },
    { id: 'phone', label: 'Mobile', type: 'tel', required: true },
    { id: 'interests', label: 'What do you need?', type: 'checkboxes', required: true, options: ['Design', 'Development'] },
  ] };
  assert.deepEqual(snapshot(draft).inquiryFields, draft.inquiryFields);
  assert.equal(draftSchema.safeParse({ ...draft, inquiryFields: [...draft.inquiryFields, draft.inquiryFields[0]] }).success, false);
  assert.equal(draftSchema.safeParse({ ...draft, inquiryFields: draft.inquiryFields.map(f => f.id === 'interests' ? { ...f, options: [] } : f) }).success, false);
});

test('custom inquiry validation preserves multiple selections and enforces required and listed values', async () => {
  const { readInquiry, inquiryFields } = await import('../lib/inquiry-fields.ts');
  const fields = [
    { id: 'name', label: 'Full name', type: 'text', required: true },
    { id: 'choice', label: 'Services', type: 'checkboxes', required: true, options: ['Design', 'Development'] },
  ];
  const form = new FormData();
  assert.match(readInquiry(fields, form).error, /Full name/);
  form.set('field_name', 'A visitor');
  assert.match(readInquiry(fields, form).error, /Services/);
  form.append('field_choice', 'Design');
  form.append('field_choice', 'Development');
  assert.deepEqual(readInquiry(fields, form).answers[1].value, ['Design', 'Development']);
  form.append('field_choice', 'Injected option');
  assert.match(readInquiry(fields, form).error, /listed option/);
  const legacy = inquiryFields({ enquiryAskService: true, enquiryOptions: ['Consultation'] });
  assert.equal(legacy.find(f => f.id === 'service').type, 'dropdown');
});

test('save contact publishes phone and custom saved name without an external URL', () => {
  const draft = starter('Business profile');
  draft.links = [{ id: crypto.randomUUID(), title: 'Save my contact', url: '', visible: true,
    kind: 'contact', contactName: 'Custom display name', contactPhone: '+91 98765 43210', contactCompany: 'My business' }];
  assert.equal(snapshot(draft).links[0].contactName, 'Custom display name');
  assert.throws(() => snapshot({ ...draft, links: [{ ...draft.links[0], contactPhone: '123' }] }), /contact phone/);
});

test('contact card escapes injected lines and folds Unicode without splitting characters', async () => {
  const { contactCard } = await import('../lib/contact-card.ts');
  const card = contactCard({ name: 'Business; name\nInjected', phone: '+91 98765 43210',
    company: 'क'.repeat(100), email: 'hello@example.com' });
  assert.match(card, /FN:Business\\; name\\nInjected/);
  assert.match(card, /TEL;TYPE=CELL:\+919876543210/);
  assert.ok(card.endsWith('END:VCARD\r\n'));
  for (const line of card.split('\r\n')) assert.ok(Buffer.byteLength(line) <= 75);
  assert.ok(!card.includes('\r\nInjected'));
});

test('custom confirmation text survives publishing and respects its length limit', () => {
  const draft = { ...starter('Enquiries'), inquiryConfirmationMessage: 'Thank you!\nWe will contact you soon.' };
  assert.equal(snapshot(draft).inquiryConfirmationMessage, draft.inquiryConfirmationMessage);
  assert.equal(draftSchema.safeParse({ ...draft, inquiryConfirmationMessage: 'x'.repeat(501) }).success, false);
  assert.equal(snapshot({ ...draft, inquiryConfirmationMessage: '' }).inquiryConfirmationMessage, '');
});
