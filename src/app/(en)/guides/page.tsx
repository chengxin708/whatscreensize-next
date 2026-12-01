import { GuidesView } from '@/views/GuidesView';
import { meta } from '@/lib/pageMeta';

export const metadata = meta.guides('en');

export default function Page() {
  return <GuidesView lang='en' />;
}
