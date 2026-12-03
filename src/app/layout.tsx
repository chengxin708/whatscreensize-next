import type { Metadata, Viewport } from 'next';
import { Archivo } from 'next/font/google';
import { getAdSenseClient } from '@/lib/ads';
import { BRAND, SITE_URL } from '@/lib/seo';
import './globals.css';

const archivo = Archivo({
  subsets: ['latin'],
  axes: ['wdth'],
  variable: '--font-archivo',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: BRAND, template: `%s | ${BRAND}` },
  applicationName: BRAND,
  icons: { icon: '/icon.svg' },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = {
  themeColor: '#ffffff',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const ga = process.env.NEXT_PUBLIC_GA_ID;
  const adClient = getAdSenseClient();
  return (
    <html lang="en" className={archivo.variable} suppressHydrationWarning>
      <head>
        {adClient && (
          <>
            <meta name="google-adsense-account" content={adClient} />
            <script
              async
              src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adClient}`}
              crossOrigin="anonymous"
            />
          </>
        )}
        {ga && (
          <>
            <script async src={`https://www.googletagmanager.com/gtag/js?id=${ga}`} />
            <script
              dangerouslySetInnerHTML={{
                __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config',${JSON.stringify(ga)});`,
              }}
            />
          </>
        )}
      </head>
      <body>{children}</body>
    </html>
  );
}
