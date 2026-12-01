import { DealsView } from '@/views/DealsView';
import { meta } from '@/lib/pageMeta';

export const metadata = meta.deals('zh');

export default function Page() {
  return <DealsView lang='zh' />;
}
