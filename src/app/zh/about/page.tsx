import { InfoView } from '@/views/InfoView';
import { meta } from '@/lib/pageMeta';

export const metadata = meta.info('zh', 'about');

export default function Page() {
  return <InfoView lang="zh" page="about" />;
}
