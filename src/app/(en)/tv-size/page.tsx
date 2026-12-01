import { DistanceHubView } from '@/views/DistanceView';
import { meta } from '@/lib/pageMeta';

export const metadata = meta.distanceHub('en');

export default function Page() {
  return <DistanceHubView lang='en' />;
}
