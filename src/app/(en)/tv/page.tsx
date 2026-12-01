import { TvIndexView } from '@/views/TvIndexView';
import { meta } from '@/lib/pageMeta';

export const metadata = meta.tvIndex('en');

export default function Page() {
  return <TvIndexView lang='en' />;
}
