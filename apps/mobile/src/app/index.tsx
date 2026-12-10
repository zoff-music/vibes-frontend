import { useWebPageLink } from '@/hooks/use-web-page-link';
import { RoomsScreen } from '../components/rooms/rooms-screen';

export { ErrorBoundary } from '@/components/route-error-boundary';

export default function IndexRoute() {
  useWebPageLink();

  return <RoomsScreen />;
}
