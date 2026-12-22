import type { MetadataRoute } from 'next';
import { BRAND } from '@/lib/seo';

export const dynamic = 'force-static';

/**
 * Web app manifest: lets phones install the site, and is what the Android app (a Trusted Web
 * Activity, see android/) is built from.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: BRAND,
    short_name: 'Screen Size',
    description: 'Find the right TV size for your room, then the best TV at that size, with prices checked every day.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#ffffff',
    categories: ['shopping', 'utilities'],
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
