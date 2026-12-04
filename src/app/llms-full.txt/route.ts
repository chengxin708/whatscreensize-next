import { llmsFullTxt } from '@/lib/llms';

/** /llms-full.txt — /llms.txt plus every table, the scoring method and all guides in full. */
export const dynamic = 'force-static';

export function GET() {
  return new Response(llmsFullTxt(), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
