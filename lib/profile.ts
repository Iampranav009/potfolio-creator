import { z } from 'zod';

export const handleSchema = z.string().min(3).max(32).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const linkUrl = z.url({ protocol: /^https?$/ }).max(2048);
const color = z.string().regex(/^#[0-9a-f]{6}$/i);
const imagePath = z.string().regex(/^[a-f0-9-]{36}[/][a-f0-9-]{36}[.](png|jpg|webp)$/);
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
};
export const linkIconIds = ['whatsapp', 'youtube', 'facebook', 'instagram', 'github', 'x', 'linkedin', 'portfolio'] as const;
export const themes = {
  linen: { background: '#f7f0e6', text: '#30231d', button: '#eadacb', buttonText: '#30231d' },
  dusk: { background: '#282032', text: '#faf0ff', button: '#463851', buttonText: '#faf0ff' },
  mint: { background: '#e1eddf', text: '#20382b', button: '#c2dbc5', buttonText: '#20382b' },
};
export const draftSchema = z.object({
  name: z.string().max(60),
  bio: z.string().max(300),
  avatar: imagePath.nullable(),
  banner: imagePath.nullable().optional(),
  nameFont: z.enum(['modern', 'editorial', 'classic', 'mono']).optional(),
  header: z.enum(['compact', 'hero']),
  socials: z.array(z.object({ label: z.string().max(30), url: z.string().max(2048) })).max(5),
  links: z.array(z.object({
    id: z.uuid(), title: z.string().max(80), url: z.string().max(2048), visible: z.boolean(),
    icon: z.enum(linkIconIds).optional(), iconColor: z.enum(['brand', 'theme']).optional(),
  })).max(50),
  featured: z.uuid().nullable(),
  design: z.object({
    background: color, text: color, button: color, buttonText: color,
    shape: z.enum(['soft', 'pill', 'square']), font: z.enum(['sans', 'serif', 'mono']),
    gradient: z.enum(['apricot', 'lilac', 'tide', 'midnight']).nullable().optional(),
  }),
}).superRefine((draft, context) => {
  if (new Set(draft.links.map(link => link.id)).size !== draft.links.length) {
    context.addIssue({ code: 'custom', message: 'Link IDs must be unique.' });
  }
});

export type Draft = z.infer<typeof draftSchema>;
export type EditorState = {
  handle: string; revision: number; published_revision: number | null;
  suspended: boolean; draft: Draft; plan: 'free' | 'pro';
};

export function starter(name = ''): Draft {
  return { name, bio: '', avatar: null, header: 'compact', socials: [], links: [], featured: null,
    design: { ...themes.linen, shape: 'soft', font: 'sans' } };
}

export function snapshot(input: Draft) {
  const draft = draftSchema.parse(input);
  const links = draft.links.filter(link => link.visible);
  if (!draft.name.trim()) throw new Error('Add a display name before publishing.');
  if (links.some(link => !link.title.trim() || !linkUrl.safeParse(link.url).success)) {
    throw new Error('Give each visible link a title and a valid HTTP or HTTPS address.');
  }
  const socials = draft.socials.filter(social => social.label.trim() || social.url.trim());
  if (socials.some(social => !social.label.trim() || !linkUrl.safeParse(social.url).success)) {
    throw new Error('Give each social link a label and a valid HTTP or HTTPS address.');
  }
  return { ...draft, name: draft.name.trim(), links, socials,
    featured: links.some(link => link.id === draft.featured) ? draft.featured : null };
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
  const gradient = design.gradient ? gradients[design.gradient] : null;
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
