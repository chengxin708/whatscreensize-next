import { HomeView } from '@/views/HomeView';
import { meta } from '@/lib/pageMeta';

export const metadata = meta.home('zh');

export default function Page() {
  return <HomeView lang='zh' />;
}
