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
  icons: { icon: '/icon.svg', apple: '/apple-touch-icon.png' },
  appleWebApp: { capable: true, title: 'Screen Size', statusBarStyle: 'default' },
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
            {/* store_click: which store link was clicked, on which page. Tagged links carry data-store / data-kind / data-item. */}
            <script
              dangerouslySetInnerHTML={{
                __html: `document.addEventListener('click',function(e){var a=e.target&&e.target.closest&&e.target.closest('a[data-store]');if(!a)return;var h='';try{h=new URL(a.href).hostname}catch(_){}gtag('event','store_click',{store:(a.getAttribute('data-store')||h).toLowerCase().replace(/[^a-z]/g,''),link_kind:a.getAttribute('data-kind')||'',item:a.getAttribute('data-item')||'',link_domain:h,page_path:location.pathname})},true);`,
              }}
            />
          </>
        )}
      </head>
      <body>{children}</body>
    </html>
  );
}
