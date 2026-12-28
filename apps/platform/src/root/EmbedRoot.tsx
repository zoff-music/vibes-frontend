import { Outlet } from '@kasperrt/smolter/preact';
import { ToastViewport } from '@vibes/ui/web';
import { useEmbedScrollContainment } from '../routes/embed.$/hooks/use-embed-scroll-containment';
import { CompactLayout, type LayoutProps } from './CompactLayout';
import stylesUrl from './embed.css?url';

export { EmbedRoomErrorBoundary as ErrorBoundary } from '../routes/embed.$/components/error-boundary';
export { shouldRevalidate } from './compact/shouldRevalidate';

export function Layout({ children }: LayoutProps) {
  useEmbedScrollContainment();
  return (
    <CompactLayout embed stylesUrl={stylesUrl}>
      {children}
    </CompactLayout>
  );
}

export default function EmbedRoot() {
  return (
    <>
      <ToastViewport />
      <Outlet />
    </>
  );
}
