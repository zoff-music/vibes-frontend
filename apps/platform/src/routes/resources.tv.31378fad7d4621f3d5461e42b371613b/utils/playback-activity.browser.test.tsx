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
  const { port1, port2 } = new MessageChannel();
  const messages = vi.spyOn(port1, 'postMessage');
  onTestFinished(() => {
    messages.mockRestore();
    port1.close();
    port2.close();
  });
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
  function subscribe(source: Window, origin: string, ports = [port1]) {
    host.dispatchEvent(
      new MessageEvent('message', {
        source,
        origin,
        data: 'zoff:tv:activity',
        ports,
      }),
    );
  }
  subscribe(host, 'null');
  subscribe(window, 'https://example.org');
  subscribe(window, 'https://localhost.example.org');
  subscribe(window, 'file://', []);
  subscribe(window, 'null', [port1, port2]);
  expect(messages).not.toHaveBeenCalled();
  subscribe(window, 'null');
  expect(messages).toHaveBeenCalledExactlyOnceWith('zoff:tv:playing');
  events.onStateChange({ data: 3 });
  expect(messages).toHaveBeenLastCalledWith('zoff:tv:inactive');
  events.onStateChange({ data: 1 });
  expect(messages).toHaveBeenLastCalledWith('zoff:tv:playing');
  events.onError();
  expect(messages).toHaveBeenLastCalledWith('zoff:tv:inactive');
});

it('receives state over a real transferred port before the SDK is ready', async ({
  onTestFinished,
}) => {
  const url = URL.createObjectURL(
    new Blob(['<!doctype html>'], { type: 'text/html' }),
  );
  const frame = document.createElement('iframe');
  const { port1, port2 } = new MessageChannel();
  onTestFinished(() => {
    port1.close();
    frame.remove();
    URL.revokeObjectURL(url);
  });
  const loaded = new Promise<void>((resolve) => {
    frame.onload = () => resolve();
  });
  frame.src = url;
  document.body.append(frame);
  await loaded;
  const host = frame.contentWindow!;
  const script = host.document.createElement('script');
  script.textContent = scriptSource;
  host.document.body.append(script);
  const states: unknown[] = [];
  port1.onmessage = (event: MessageEvent<unknown>) => states.push(event.data);
  host.postMessage('zoff:tv:activity', window.location.origin, [port2]);
  await expect.poll(() => states).toEqual(['zoff:tv:inactive']);
  Object.assign(host, {
    YT: {
      Player: class {
        constructor(_id: string, { events }: { events: PlayerEvents }) {
          events.onStateChange({ data: 1 });
        }
      },
    },
  });
  host.onYouTubeIframeAPIReady!();
  await expect
    .poll(() => states)
    .toEqual(['zoff:tv:inactive', 'zoff:tv:playing']);
});
