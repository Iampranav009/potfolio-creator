export const siteName = 'Foliolynk';
export const siteTagline = 'Your work. One link.';
export const siteDescription = 'Create a professional portfolio for your projects, services, social profiles, and contact links—all in one shareable page.';

export function siteUrl() {
  return new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000');
}
