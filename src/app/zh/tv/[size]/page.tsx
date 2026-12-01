import { SizeView, sizeParams } from '@/views/SizeView';
import { meta } from '@/lib/pageMeta';

type Props = { params: Promise<{ size: string }> };

export const dynamicParams = false;
export const generateStaticParams = sizeParams;

export async function generateMetadata({ params }: Props) {
  const { size } = await params;
  return meta.size('zh', Number(size));
}

export default async function Page({ params }: Props) {
  const { size } = await params;
  return <SizeView lang='zh' size={Number(size)} />;
}
