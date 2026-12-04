import type { Metadata } from 'next';
import './globals.css';
import { siteDescription, siteName, siteTagline, siteUrl } from '@/lib/site';

export const metadata: Metadata = {
  metadataBase: siteUrl(),
  applicationName: siteName,
  title: { default: `${siteName} — ${siteTagline}`, template: `%s | ${siteName}` },
  description: siteDescription,
  keywords: ['online portfolio', 'portfolio builder', 'creator portfolio', 'link in bio', 'freelancer portfolio'],
  authors: [{ name: siteName }],
  creator: siteName,
  publisher: siteName,
  openGraph: {
    type: 'website',
    siteName,
    title: `${siteName} — ${siteTagline}`,
    description: siteDescription,
    url: '/',
  },
  twitter: { card: 'summary', title: `${siteName} — ${siteTagline}`, description: siteDescription },
  robots: { index: true, follow: true },
  manifest: '/manifest.webmanifest',
};

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
