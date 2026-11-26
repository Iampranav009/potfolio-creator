import { siFacebook, siGithub, siInstagram, siWhatsapp, siYoutube, siX } from 'simple-icons';
import { linkIconIds } from './profile';

export const linkedIn = {
  title: 'LinkedIn',
  hex: '0A66C2',
  path: 'M20.45 20.45h-3.56v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.42v1.56h.05a3.75 3.75 0 0 1 3.37-1.85c3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.33 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12ZM7.11 20.45H3.55V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z',
};

const brands = {
  whatsapp: siWhatsapp,
  youtube: siYoutube,
  facebook: siFacebook,
  instagram: siInstagram,
  github: siGithub,
  x: siX,
  linkedin: linkedIn,
};

export function linkIcon(id: (typeof linkIconIds)[number], color?: 'brand' | 'theme') {
  if (id === 'portfolio') return {
    path: 'M9 4a2 2 0 0 0-2 2v2H5a3 3 0 0 0-3 3v6a3 3 0 0 0 3 3h14a3 3 0 0 0 3-3v-6a3 3 0 0 0-3-3h-2V6a2 2 0 0 0-2-2zm0 4V6h6v2zm-5 4v-1a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v1zm0 2h16v3a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z',
    fill: 'currentColor', label: 'Portfolio',
  };
  return { path: brands[id].path, fill: color === 'brand' ? '#' + brands[id].hex : 'currentColor', label: brands[id].title };
}
