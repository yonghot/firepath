import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Providers } from '@/components/providers';
import { organizationJsonLd, publisherJsonLd } from '@/components/common/json-ld';
import { resolveAdsenseClientId } from '@/lib/ads-env';
import { ConsentDefault } from '@/components/ads/consent-default';
import { AdLoader } from '@/components/ads/ad-loader';
import { buildAdEligibilityRules } from '@/lib/ad-eligibility';
import { SCENARIO_OUT_OF_ADDRESS } from '@/lib/engine/url-state';
import { SITE_URL } from '@/lib/site';

const inter = Inter({
  variable: '--font-sans',
  subsets: ['latin'],
  display: 'optional',
});

export const viewport: Viewport = {
  themeColor: '#065F53',
};

const _adsenseId = resolveAdsenseClientId();

export const metadata: Metadata = {
  title: {
    default: 'FIREPath — All FIRE Types in One Beautiful Calculator',
    template: '%s | FIREPath',
  },
  description:
    'Compare 5 FIRE types (Lean, Regular, Fat, Coast, Barista) on one interactive timeline. Free FIRE calculator with real-time charts.',
  keywords: ['FIRE calculator', 'financial independence', 'early retirement', 'LeanFIRE', 'FatFIRE', 'CoastFIRE', 'BaristaFIRE'],
  metadataBase: new URL(SITE_URL),
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'FIREPath',
  },
  openGraph: {
    title: 'FIREPath — All FIRE Types in One Beautiful Calculator',
    description: 'Compare 5 FIRE types on one interactive timeline.',
    type: 'website',
    siteName: 'FIREPath',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'FIREPath — All FIRE Types in One Beautiful Calculator',
    description: 'Compare 5 FIRE types on one interactive timeline.',
  },
  // No explicit index/follow: a 404 gets Next's own noindex, and an explicit "index, follow" beside it is a conflicting robots pair.
  robots: {
    'max-image-preview': 'large',
  },
  ..._adsenseId && { other: { 'google-adsense-account': _adsenseId } },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'FIREPath',
    description:
      'Compare 5 FIRE types (Lean, Regular, Fat, Coast, Barista) on one interactive timeline. Free FIRE calculator with real-time charts.',
    applicationCategory: 'FinanceApplication',
    operatingSystem: 'Web',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
  };

  const websiteJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'FIREPath',
    url: SITE_URL,
    publisher: publisherJsonLd(),
  };

  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <ConsentDefault />
        <script dangerouslySetInnerHTML={{ __html: SCENARIO_OUT_OF_ADDRESS }} />
        {_adsenseId && <AdLoader clientId={_adsenseId} rules={buildAdEligibilityRules()} />}
      </head>
      <body className="min-h-full flex flex-col font-sans">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        {/* Sitewide publisher identity. */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd()) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
        />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
