import { GuideView, guideParams } from '@/views/GuidesView';
import { meta } from '@/lib/pageMeta';

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = guideParams;

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  return meta.guide('en', slug);
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  return <GuideView lang='en' slug={slug} />;
}
