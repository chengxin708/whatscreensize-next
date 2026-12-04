import { llmsTxt } from '@/lib/llms';

/** /llms.txt — a plain-text map of the site, with its key facts, for AI assistants and answer engines. */
export const dynamic = 'force-static';

export function GET() {
  return new Response(llmsTxt(), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
