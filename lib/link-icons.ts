import { siFacebook, siGithub, siInstagram, siWhatsapp, siYoutube } from 'simple-icons';
import { linkIconIds } from './profile';

const brands = {
  whatsapp: siWhatsapp,
  youtube: siYoutube,
  facebook: siFacebook,
  instagram: siInstagram,
  github: siGithub,
};

export function linkIcon(id: (typeof linkIconIds)[number], color?: 'brand' | 'theme') {
  if (id === 'portfolio') return {
    path: 'M9 4a2 2 0 0 0-2 2v2H5a3 3 0 0 0-3 3v6a3 3 0 0 0 3 3h14a3 3 0 0 0 3-3v-6a3 3 0 0 0-3-3h-2V6a2 2 0 0 0-2-2zm0 4V6h6v2zm-5 4v-1a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v1zm0 2h16v3a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z',
    fill: 'currentColor', label: 'Portfolio',
  };
  return { path: brands[id].path, fill: color === 'brand' ? '#' + brands[id].hex : 'currentColor', label: brands[id].title };
}
