import { MonitorView } from '@/views/MonitorView';
import { meta } from '@/lib/pageMeta';

export const metadata = meta.monitor('en');

export default function Page() {
  return <MonitorView lang='en' />;
}
