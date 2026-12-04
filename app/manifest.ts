import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Foliolynk',
    short_name: 'Foliolynk',
    description: 'Your work. One link.',
    start_url: '/',
    display: 'standalone',
    background_color: '#f7f0e6',
    theme_color: '#30231d',
    icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' }],
  };
}
