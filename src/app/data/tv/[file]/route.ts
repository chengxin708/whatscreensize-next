import { availableSizes, listingsForSize } from '@/lib/catalog/data';
import { toCompact } from '@/lib/reco/recommend';

/** /data/tv/65.json — compact TV records the home calculator loads when the size changes. */
export const dynamic = 'force-static';
export const dynamicParams = false;

export function generateStaticParams() {
  return availableSizes().map((s) => ({ file: `${s.size}.json` }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const size = Number(file.replace(/\.json$/, ''));
  return Response.json(listingsForSize(size).map(toCompact));
}
