import { InfoView } from '@/views/InfoView';
import { meta } from '@/lib/pageMeta';

export const metadata = meta.info('zh', 'methodology');

export default function Page() {
  return <InfoView lang="zh" page="methodology" />;
}
