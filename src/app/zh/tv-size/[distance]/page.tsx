import { DistanceView, distanceParams } from '@/views/DistanceView';
import { parseDistanceSlug } from '@/lib/faq';
import { meta } from '@/lib/pageMeta';

type Props = { params: Promise<{ distance: string }> };

export const dynamicParams = false;
export const generateStaticParams = distanceParams;

export async function generateMetadata({ params }: Props) {
  const { distance } = await params;
  return meta.distance('zh', parseDistanceSlug(distance) ?? 0);
}

export default async function Page({ params }: Props) {
  const { distance } = await params;
  return <DistanceView lang='zh' ft={parseDistanceSlug(distance) ?? 0} />;
}
