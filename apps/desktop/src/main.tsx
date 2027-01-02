import { initializeBrowserAnalytics } from '@vibes/api/browserAnalytics';
import { usePlaybackStore } from '@vibes/shared';
import { configureCast } from '@vibes/shared/cast';
import { render } from 'preact';
import { App } from './App';
import { desktopBridge } from './utils/desktopBridge';
import { startDesktopWindow } from './utils/desktopStart';
import './index.css';

const root = document.getElementById('root');
if (!root) throw new Error('Missing desktop root');
const bridge = desktopBridge();
const floating = /ZoffFloating/.test(navigator.userAgent);
startDesktopWindow();
// The tray and transport extrapolate from the playback anchor. Only hosts
// need the shared clock for advancing the queue.
usePlaybackStore.setState({ positionUpdates: 'host-only' });
configureCast(Boolean(bridge?.cast), async () => {
  const { DesktopCastManager } = await import(
    './services/cast/DesktopCastManager'
  );
  return new DesktopCastManager();
});
if (bridge)
  initializeBrowserAnalytics({
    desktop: {
      platform: bridge.platform,
      version: bridge.version,
      windowKind: floating ? 'floating' : 'main',
    },
  });
render(<App floating={floating} />, root);
