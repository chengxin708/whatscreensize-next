import { HomeView } from '@/views/HomeView';
import { meta } from '@/lib/pageMeta';

export const metadata = meta.home('en');

export default function Page() {
  return <HomeView lang='en' />;
}
