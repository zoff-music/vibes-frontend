import { expect, it, vi } from 'vitest';
import scriptSource from './playback-activity.js?raw';

interface PlayerEvents {
  onReady: (event: { target: { getPlayerState: () => number } }) => void;
  onStateChange: (event: { data: number }) => void;
  onError: () => void;
}

it('reports only YouTube state to a subscribed TV parent', ({
  onTestFinished,
}) => {
  const frame = document.createElement('iframe');
  document.body.append(frame);
  onTestFinished(() => frame.remove());
  const host = frame.contentWindow!;
  const messages = vi.spyOn(window, 'postMessage').mockImplementation(() => {});
  onTestFinished(() => messages.mockRestore());
  const Player = vi.fn(
    class {
      constructor(id: string, options: { events: PlayerEvents }) {
        expect(id).toBe('player');
        options.events.onReady({ target: { getPlayerState: () => 1 } });
      }
    },
  );
  Object.assign(host, { YT: { Player } });
  const script = host.document.createElement('script');
  script.textContent = scriptSource;
  host.document.body.append(script);
  host.onYouTubeIframeAPIReady!();
  const { events } = Player.mock.calls[0]![1];
  function subscribe(source: Window, origin: string) {
    host.dispatchEvent(
      new MessageEvent('message', {
        source,
        origin,
        data: 'zoff:tv:activity',
      }),
    );
  }
  subscribe(host, 'null');
  subscribe(window, 'https://example.org');
  expect(messages).not.toHaveBeenCalled();
  subscribe(window, 'null');
  expect(messages).toHaveBeenCalledExactlyOnceWith('zoff:tv:playing', '*');
  events.onStateChange({ data: 3 });
  expect(messages).toHaveBeenLastCalledWith('zoff:tv:inactive', '*');
  events.onStateChange({ data: 1 });
  expect(messages).toHaveBeenLastCalledWith('zoff:tv:playing', '*');
  events.onError();
  expect(messages).toHaveBeenLastCalledWith('zoff:tv:inactive', '*');
});
