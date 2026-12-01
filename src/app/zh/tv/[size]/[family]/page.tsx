import { ModelView, modelParams } from '@/views/ModelView';
import { meta } from '@/lib/pageMeta';

type Props = { params: Promise<{ size: string; family: string }> };

export const dynamicParams = false;
export const generateStaticParams = modelParams;

export async function generateMetadata({ params }: Props) {
  const { size, family } = await params;
  return meta.model('zh', Number(size), family);
}

export default async function Page({ params }: Props) {
  const { size, family } = await params;
  return <ModelView lang='zh' size={Number(size)} family={family} />;
}
