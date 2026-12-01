import { DistanceView, distanceParams } from '@/views/DistanceView';
import { parseDistanceSlug } from '@/lib/faq';
import { meta } from '@/lib/pageMeta';

type Props = { params: Promise<{ distance: string }> };

export const dynamicParams = false;
export const generateStaticParams = distanceParams;

export async function generateMetadata({ params }: Props) {
  const { distance } = await params;
  return meta.distance('en', parseDistanceSlug(distance) ?? 0);
}

export default async function Page({ params }: Props) {
  const { distance } = await params;
  return <DistanceView lang='en' ft={parseDistanceSlug(distance) ?? 0} />;
}
