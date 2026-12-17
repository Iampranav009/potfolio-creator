import { z } from 'zod';

export const handleSchema = z.string().min(3).max(32).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const linkUrl = z.url({ protocol: /^https?$/ }).max(2048);
const color = z.string().regex(/^#[0-9a-f]{6}$/i);
export const storedImagePath = /^[a-f0-9-]{36}\/[a-f0-9-]{36}\.(png|jpg|webp)$/;
const imagePath = z.string().regex(storedImagePath);
export const nameFonts = {
  modern: { label: 'Modern', family: '"Manrope", system-ui, sans-serif' },
  editorial: { label: 'Editorial', family: '"Instrument Serif", Georgia, serif' },
};
export function profileNameFont(draft: Draft) {
  const selected = draft.nameFont;
  if (selected === 'editorial' || selected === 'classic' || (!selected && draft.design.font === 'serif')) return 'editorial';
  return 'modern';
}
export const gradients = {
  apricot: { label: 'Apricot', from: '#fff2de', to: '#f6cabc' },
  lilac: { label: 'Lilac', from: '#f4eeff', to: '#d7cff8' },
  tide: { label: 'Tide', from: '#e9f6f5', to: '#b9dcca' },
  midnight: { label: 'Midnight', from: '#231f39', to: '#453662' },
  sorbet: { label: 'Sorbet', from: '#ffd9e8', to: '#ffe9b7' },
  daybreak: { label: 'Daybreak', from: '#d6e7ff', to: '#eee0ff' },
  matcha: { label: 'Matcha', from: '#edf7bf', to: '#bfe6c6' },
  ultraviolet: { label: 'Ultraviolet', from: '#301957', to: '#663a9d' },
};
export const linkIconIds = ['whatsapp', 'youtube', 'facebook', 'instagram', 'github', 'x', 'linkedin', 'portfolio'] as const;
export const themes = {
  linen: { background: '#f7f0e6', text: '#30231d', button: '#eadacb', buttonText: '#30231d' },
  dusk: { background: '#282032', text: '#faf0ff', button: '#463851', buttonText: '#faf0ff' },
  mint: { background: '#e1eddf', text: '#20382b', button: '#c2dbc5', buttonText: '#20382b' },
  orchid: { background: '#eee3ff', text: '#392061', button: '#d9c2ff', buttonText: '#392061' },
  lemonade: { background: '#fff3bc', text: '#453613', button: '#ffe08a', buttonText: '#453613' },
  lagoon: { background: '#d6f3f3', text: '#154046', button: '#a9e0e2', buttonText: '#154046' },
  cherry: { background: '#531831', text: '#fff1f5', button: '#842a51', buttonText: '#fff1f5' },
  ink: { background: '#191b21', text: '#f3f4ff', button: '#333744', buttonText: '#f3f4ff' },
};
export const availabilityLabels = { available: 'Available for work', limited: 'Limited availability', unavailable: 'Currently unavailable' } as const;

export const inquiryFieldSchema = z.object({
  id: z.string().regex(/^[a-zA-Z0-9_-]{1,64}$/),
  label: z.string().trim().min(1).max(100),
  type: z.enum(['text', 'textarea', 'email', 'tel', 'dropdown', 'checkboxes']),
  required: z.boolean(),
  options: z.array(z.string().trim().min(1).max(120)).max(30).optional(),
}).superRefine((field, ctx) => {
  if (['dropdown', 'checkboxes'].includes(field.type) && !field.options?.length)
    ctx.addIssue({ code: 'custom', message: 'Add at least one option.' });
  if (field.options && new Set(field.options).size !== field.options.length)
    ctx.addIssue({ code: 'custom', message: 'Options must be unique.' });
});
export const draftSchema = z.object({
  name: z.string().max(60),
  bio: z.string().max(300),
  inquiryTitle: z.string().trim().min(1).max(100).optional(),
  inquiryConfirmationMessage: z.string().trim().max(500).optional(),
  inquirySubmitLabel: z.string().trim().min(1).max(60).optional(),
  inquiryFields: z.array(inquiryFieldSchema).max(30).superRefine((fields, ctx) => {
    if (new Set(fields.map(f => f.id)).size !== fields.length)
      ctx.addIssue({ code: 'custom', message: 'Field IDs must be unique.' });
    for (const [id, type] of [['name', 'text'], ['email', 'email'], ['phone', 'tel']]) {
      if (!fields.some(f => f.id === id && f.type === type))
        ctx.addIssue({ code: 'custom', message: 'Keep name, email and phone contact fields.' });
    }
  }).optional(),
  enquiryOptionalName: z.boolean().optional(),
  enquiryOptionalEmail: z.boolean().optional(),
  enquiryRequirePhone: z.boolean().optional(),
  enquiryOptions: z.array(z.string().trim().min(1).max(120)).max(30).optional(),
  enquiriesEnabled: z.boolean().optional(),
  subscribersEnabled: z.boolean().optional(),
  enquiryEmailEnabled: z.boolean().optional(),
  enquiryAskBudget: z.boolean().optional(),
  enquiryAskService: z.boolean().optional(),
  searchTitle: z.string().max(70).optional(),
  searchDescription: z.string().max(160).optional(),
  noIndex: z.boolean().optional(),
  hideBranding: z.boolean().optional(),
  availability: z.enum(['available', 'limited', 'unavailable']).optional(),
  avatar: imagePath.nullable(),
  banner: imagePath.nullable().optional(),
  shareImage: imagePath.nullable().optional(),
  nameFont: z.enum(['modern', 'editorial', 'classic', 'mono']).optional(),
  header: z.enum(['compact', 'hero']),
  contentLayout: z.enum(['compact', 'wide', 'grid']).optional(),
  socials: z.array(z.object({ label: z.string().max(30), url: z.string().max(2048), image: imagePath.optional() })).max(5),
  links: z.array(z.object({
    id: z.uuid(), title: z.string().max(80), url: z.string().max(2048), visible: z.boolean(),
    archived: z.boolean().optional(),
    startsAt: z.iso.datetime().optional(),
    endsAt: z.iso.datetime().optional(),
    kind: z.enum(['link', 'project', 'heading', 'text', 'image', 'video', 'service', 'whatsapp', 'testimonial', 'resume', 'contact']).optional(),
    contactName: z.string().trim().max(100).optional(),
    contactPhone: z.string().trim().max(30).optional(),
    contactEmail: z.string().trim().max(254).optional(),
    contactCompany: z.string().trim().max(100).optional(),
    whatsappNumber: z.string().max(32).optional(),
    whatsappMessage: z.string().max(300).optional(),
    image: imagePath.optional(),
    resumeFile: z.string().regex(/^[a-f0-9-]{36}\/[a-f0-9-]{36}\.pdf$/).optional(),
    imageAlt: z.string().max(160).optional(),
    description: z.string().max(240).optional(),
    priceLabel: z.string().max(50).optional(),
    icon: z.enum(linkIconIds).optional(), iconColor: z.enum(['brand', 'theme']).optional(),
  })).max(50),
  featured: z.uuid().nullable(),
  design: z.object({
    background: color, text: color, button: color, buttonText: color,
    shape: z.enum(['soft', 'pill', 'square']), font: z.enum(['sans', 'serif', 'mono']),
    gradient: z.enum([...(Object.keys(gradients) as (keyof typeof gradients)[]), 'custom']).nullable().optional(),
    customGradient: z.object({ from: color, to: color }).optional(),
  }),
}).superRefine((draft, context) => {
  if (new Set(draft.links.map(link => link.id)).size !== draft.links.length) {
    context.addIssue({ code: 'custom', message: 'Link IDs must be unique.' });
  }
});

export type Draft = z.infer<typeof draftSchema>;

export function profileSearchPreview(profile: Draft) {
  return {
    title: profile.searchTitle?.trim() || (profile.name.trim() || 'Your name') + ' | Foliolynk',
    description: profile.searchDescription?.trim() || profile.bio.trim(),
  };
}

export const portfolioTemplates = {
  developer: { label: 'Developer', theme: 'dusk', sections: ['Selected projects', 'Open source', 'Contact'] },
  designer: { label: 'Designer', theme: 'linen', sections: ['Selected work', 'Services', 'Contact'] },
  photographer: { label: 'Photographer', theme: 'mint', sections: ['Gallery', 'Sessions', 'Bookings'] },
  agency: { label: 'Agency', theme: 'dusk', sections: ['Case studies', 'Services', 'Client testimonials', 'Start a project'], pro: true, layout: 'grid', gradient: 'midnight' },
  musician: { label: 'Musician', theme: 'dusk', sections: ['Latest releases', 'Live dates', 'Press and bookings'], pro: true, layout: 'wide', gradient: 'midnight' },
  coach: { label: 'Coach', theme: 'mint', sections: ['Coaching programs', 'Client stories', 'Book a consultation'], pro: true, layout: 'wide', gradient: 'tide' },
} as const;

export function applyPortfolioTemplate(draft: Draft, template: keyof typeof portfolioTemplates, createId: () => string): Draft {
  const preset = portfolioTemplates[template];
  const { theme, sections } = preset;
  const links = draft.links.length ? draft.links : sections.map(title => ({
    id: createId(), title, url: '', visible: true, kind: 'heading' as const,
  }));
  return { ...draft, links, header: 'hero',
    contentLayout: 'layout' in preset ? preset.layout : draft.contentLayout,
    design: { ...draft.design, ...themes[theme], gradient: 'gradient' in preset ? preset.gradient : null } };
}

export type EditorState = {
  handle: string; revision: number; published_revision: number | null;
  suspended: boolean; draft: Draft; plan: 'free' | 'pro';
};

export function starter(name = ''): Draft {
  return { name, bio: '', avatar: null, header: 'compact', socials: [], links: [], featured: null,
    design: { ...themes.linen, shape: 'soft', font: 'sans' } };
}

export function hasDestination(block: Draft['links'][number]) {
  return !block.kind || block.kind === 'link' || block.kind === 'project' || block.kind === 'service' || block.kind === 'whatsapp' || block.kind === 'resume';
}

const identityHosts = new Set([
  'behance.net', 'dribbble.com', 'facebook.com', 'github.com', 'instagram.com', 'linkedin.com',
  'medium.com', 'pinterest.com', 'tiktok.com', 'threads.net', 'x.com', 'youtube.com',
]);

export function identityProfileUrl(value: string) {
  const parsed = URL.parse(value);
  if (!parsed || parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.port) return null;
  const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
  if (!identityHosts.has(host)) return null;
  const parts = parsed.pathname.split('/').filter(Boolean);
  if (!parts.length) return null;
  if (host === 'linkedin.com' && !['in', 'company'].includes(parts[0])) return null;
  if (host === 'instagram.com' && ['p', 'reel', 'stories', 'explore'].includes(parts[0])) return null;
  if (host === 'github.com' && ['features', 'marketplace', 'orgs', 'settings', 'topics'].includes(parts[0])) return null;
  if (host === 'youtube.com' && !(parts[0].startsWith('@') || ['channel', 'c', 'user'].includes(parts[0]))) return null;
  if (host === 'x.com' && ['home', 'explore', 'search', 'settings', 'i'].includes(parts[0])) return null;
  parsed.hash = '';
  parsed.search = '';
  return parsed.href;
}

export function profileIdentityUrls(profile: Draft) {
  const explicit = profile.socials.map(social => linkUrl.safeParse(social.url).success ? social.url : null);
  const recognized = profile.links.filter(link => isBlockActive(link)).map(link => identityProfileUrl(link.url));
  return [...new Set([...explicit, ...recognized].filter((url): url is string => !!url))];
}

export function isBlockActive(block: Draft['links'][number], now = Date.now()) {
  return !block.archived && block.visible && (!block.startsAt || Date.parse(block.startsAt) <= now)
    && (!block.endsAt || now < Date.parse(block.endsAt));
}

export function whatsappUrl(number = '', message = '') {
  const digits = number.trim().replace(/^\+/, '').replace(/[ ()-]/g, '');
  if (!/^[1-9]\d{6,14}$/.test(digits)) return null;
  const url = new URL('https://wa.me/' + digits);
  if (message.trim()) url.searchParams.set('text', message.trim());
  return url.href;
}

export function blockUsesImage(block: Draft['links'][number]) {
  return block.kind === 'image' || hasDestination(block);
}

export function videoPlayerUrl(value: string) {
  const url = URL.parse(value);
  if (!url || url.protocol !== 'https:' || url.username || url.password || url.port) return null;
  const host = url.hostname;
  if (['youtu.be', 'youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(host)) {
    const id = host === 'youtu.be' ? url.pathname.slice(1)
      : url.pathname === '/watch' ? url.searchParams.get('v')
      : /^\/(?:shorts|embed)\/([^/]+)$/.exec(url.pathname)?.[1];
    return id && /^[\w-]{11}$/.test(id) ? 'https://www.youtube.com/embed/' + id : null;
  }
  const match = host === 'player.vimeo.com' ? /^\/video\/(\d+)\/?$/.exec(url.pathname)
    : ['vimeo.com', 'www.vimeo.com'].includes(host) ? /^\/(\d+)(?:\/([a-f\d]+))?\/?$/i.exec(url.pathname) : null;
  if (!match) return null;
  const hash = match[2] ?? url.searchParams.get('h');
  if (hash !== null && !/^[a-f\d]{1,64}$/i.test(hash)) return null;
  return 'https://player.vimeo.com/video/' + match[1] + (hash ? '?h=' + hash : '');
}

export function snapshot(input: Draft) {
  const draft = draftSchema.parse(input);
  const links = draft.links.filter(link => link.visible && !link.archived);
  if (!draft.name.trim()) throw new Error('Add a display name before publishing.');
  if (links.some(link => !link.title.trim())) throw new Error('Give each visible block a title.');
  if (links.some(link => link.startsAt && link.endsAt && Date.parse(link.startsAt) >= Date.parse(link.endsAt))) {
    throw new Error('A scheduled block must end after it starts.');
  }
  if (links.some(link => link.kind === 'text' && !link.description?.trim())) throw new Error('Add body text to each visible text block.');
  if (links.some(link => link.kind === 'testimonial' && !link.description?.trim())) throw new Error('Add a quote to each visible testimonial.');
  if (links.some(link => link.kind === 'testimonial' && link.url && !linkUrl.safeParse(link.url).success)) {
    throw new Error('Use a valid HTTP or HTTPS address for the testimonial source.');
  }
  if (links.some(link => link.kind === 'image' && !link.image)) throw new Error('Upload a file for each visible image block.');
  if (links.some(link => link.kind === 'video' && !videoPlayerUrl(link.url))) throw new Error('Use a valid HTTPS YouTube or Vimeo video link.');
  if (links.some(link => link.kind === 'whatsapp' && !whatsappUrl(link.whatsappNumber, link.whatsappMessage))) {
    throw new Error('Enter a WhatsApp number with its country code.');
  }
  if (links.some(link => link.kind === 'contact' && (!/^\+?[0-9 ()-]+$/.test(link.contactPhone ?? '') ||
    !/^[0-9]{7,15}$/.test((link.contactPhone ?? '').replace(/\D/g, '')))))
    throw new Error('Add a valid contact phone number with 7–15 digits.');
  if (links.some(link => link.kind === 'contact' && link.contactEmail && !z.email().safeParse(link.contactEmail).success))
    throw new Error('Use a valid contact email address.');
  if (links.some(link => link.kind === 'resume' && !link.resumeFile && !linkUrl.safeParse(link.url).success)) {
    throw new Error('Add a valid HTTP or HTTPS résumé URL.');
  }
  if (links.some(link => hasDestination(link) && link.kind !== 'whatsapp' && link.kind !== 'resume' && !linkUrl.safeParse(link.url).success)) {
    throw new Error('Give each visible link or project a valid HTTP or HTTPS address.');
  }
  const socials = draft.socials.filter(social => social.label.trim() || social.url.trim() || social.image);
  if (socials.some(social => !social.label.trim() || !linkUrl.safeParse(social.url).success)) {
    throw new Error('Give each social link a label and a valid HTTP or HTTPS address.');
  }
  const publishedLinks = links.map(link => {
    const { whatsappNumber, whatsappMessage, resumeFile, ...content } = link;
    if (link.kind === 'whatsapp') return { ...content, url: whatsappUrl(whatsappNumber, whatsappMessage)!, icon: 'whatsapp' as const };
    if (link.kind === 'resume' && resumeFile) return { ...content, url: '', resumeFile };
    if (blockUsesImage(link)) return content;
    const { image, imageAlt, ...withoutImage } = content;
    return withoutImage;
  });
  return { ...draft, name: draft.name.trim(), links: publishedLinks, socials,
    featured: links.some(link => hasDestination(link) && link.id === draft.featured) ? draft.featured : null };
}

export function contrast(first: string, second: string) {
  function luminance(hex: string) {
    const channels = hex.slice(1).match(/../g)!.map(part => {
      const value = parseInt(part, 16) / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
  }
  const a = luminance(first), b = luminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

export function avatarUrl(path: string | null, handle?: string) {
  return path ? '/api/avatar?path=' + encodeURIComponent(path) + (handle ? '&handle=' + encodeURIComponent(handle) : '') : '';
}

export const fonts = { sans: nameFonts.modern.family, serif: nameFonts.editorial.family, mono: nameFonts.modern.family };

export function profileBackgrounds(design: Draft['design']) {
  const gradient = design.gradient === 'custom' ? design.customGradient : design.gradient ? gradients[design.gradient] : null;
  return gradient ? [gradient.from, gradient.to] : [design.background];
}

export function profileAppearance(draft: Draft) {
  const parts = draft.name.trim().split(/\s+/).filter(Boolean);
  const initials = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : parts[0]?.slice(0, 2);
  const backgrounds = profileBackgrounds(draft.design);
  return {
    initials: initials?.toUpperCase() || 'PL',
    style: {
      '--profile-bg': backgrounds[0],
      '--profile-fill': backgrounds.length === 2 ? 'linear-gradient(155deg,' + backgrounds.join(',') + ')' : backgrounds[0],
      '--profile-name-font': nameFonts[profileNameFont(draft)].family,
      '--profile-text': draft.design.text,
      '--profile-button': draft.design.button,
      '--profile-button-text': draft.design.buttonText,
      '--profile-radius': draft.design.shape === 'pill' ? '100px' : draft.design.shape === 'square' ? '2px' : '14px',
      'font-family': fonts[draft.design.font],
    },
  };
}
