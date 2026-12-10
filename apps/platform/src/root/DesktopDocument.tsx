import { MotionProvider, useInitialControlPaint } from '@vibes/ui/web';
import Root from '../root';

/**
 * Client-only root for the desktop shell, which has no server-rendered
 * Layout: it keeps the Layout's runtime pieces around the application. Routes
 * show placeholders only for content that comes from the network.
 */
export function DesktopDocument() {
  useInitialControlPaint();

  return (
    <MotionProvider>
      <Root />
    </MotionProvider>
  );
}
