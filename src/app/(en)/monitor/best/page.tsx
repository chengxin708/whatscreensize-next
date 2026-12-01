import { MonitorBestView } from '@/views/MonitorBestView';
import { meta } from '@/lib/pageMeta';

export const metadata = meta.monitorBest('en');

export default function Page() {
  return <MonitorBestView lang='en' />;
}
