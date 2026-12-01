import { DealsView } from '@/views/DealsView';
import { meta } from '@/lib/pageMeta';

export const metadata = meta.deals('en');

export default function Page() {
  return <DealsView lang='en' />;
}
