import { MonitorView } from '@/views/MonitorView';
import { meta } from '@/lib/pageMeta';

export const metadata = meta.monitor('zh');

export default function Page() {
  return <MonitorView lang='zh' />;
}
