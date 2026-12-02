import { InfoView } from '@/views/InfoView';
import { meta } from '@/lib/pageMeta';

export const metadata = meta.info('en', 'privacy');

export default function Page() {
  return <InfoView lang="en" page="privacy" />;
}
