import { adsTxtBody, getAdSenseClient } from '@/lib/ads';

/** /ads.txt — IAB authorized digital sellers declaration for Google AdSense. */
export const dynamic = 'force-static';

export function GET() {
  return new Response(adsTxtBody(getAdSenseClient()), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
