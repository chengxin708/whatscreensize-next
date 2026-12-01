import { MonitorModelView, monitorParams } from '@/views/MonitorModelView';
import { meta } from '@/lib/pageMeta';

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = monitorParams;

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  return meta.monitorModel('en', slug);
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  return <MonitorModelView lang='en' slug={slug} />;
}
