import { afterEach, expect, test, vi } from 'vitest';
import { MediaSessionBridge } from '../src/hooks/mediaSessionBridge';

class TestAudio extends EventTarget {
  loop = false;
  preload = '';
  volume = 1;
  currentTime = 0;
  paused = true;
  constructor(public src: string) {
    super();
  }
  async play() {
    this.paused = false;
  }
  pause() {
    this.paused = true;
  }
  removeAttribute(name: string) {
    if (name === 'src') this.src = '';
  }
  load() {}
}

function installAudio() {
  const elements: TestAudio[] = [];
  vi.stubGlobal(
    'Audio',
    class extends TestAudio {
      constructor(src: string) {
        super(src);
        elements.push(this);
      }
    },
  );
  return elements;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

test('Gecko retains an active anchor through refreshes and mirrors the room timeline on both elements', async () => {
  const elements = installAudio();
  const createUrl = vi.spyOn(URL, 'createObjectURL');
  const revokeUrl = vi.spyOn(URL, 'revokeObjectURL');
  const bridge = new MediaSessionBridge({ duration: 209.5, gecko: true });
  const [anchor, refresher] = elements;
  expect(elements).toHaveLength(2);
  expect(anchor.src).toEqual(refresher.src);
  const blob = createUrl.mock.calls[0][0];
  expect(blob).toBeInstanceOf(Blob);
  if (!(blob instanceof Blob)) throw new Error('Expected a WAV blob');
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const view = new DataView(bytes.buffer);
  expect(view.getUint32(40, true) / view.getUint32(24, true)).toBe(209.5);
  expect(bytes.length).toBe(44 + 209.5 * 8000);
  expect(bytes.slice(44, 52)).toEqual(
    Uint8Array.from([128, 129, 129, 129, 128, 127, 127, 127]),
  );
  expect((anchor.volume + refresher.volume) / 128).toBeLessThan(1e-8);

  let volume = refresher.volume;
  const changes: number[] = [];
  Object.defineProperty(refresher, 'volume', {
    get: () => volume,
    set: (value: number) => {
      expect(anchor.paused).toBe(false);
      expect(anchor.volume).toBeGreaterThan(1e-7);
      changes.push(value);
      volume = value;
    },
  });
  await bridge.play();
  refresher.dispatchEvent(new Event('timeupdate'));
  expect(changes).toEqual([0, anchor.volume]);
  bridge.syncPosition(45);
  expect(elements.map((audio) => audio.currentTime)).toEqual([45, 45]);
  bridge.syncPosition(45.1);
  expect(anchor.currentTime).toBe(45);
  bridge.pause();
  refresher.dispatchEvent(new Event('timeupdate'));
  expect(changes).toHaveLength(2);
  expect(elements.every((audio) => audio.paused)).toBe(true);

  const url = anchor.src;
  bridge.dispose();
  expect(elements.every((audio) => audio.src === '')).toBe(true);
  expect(revokeUrl).toHaveBeenCalledExactlyOnceWith(url);
});

test('browsers without a native timeline use one silent loop with no mirrored seeks', async () => {
  const elements = installAudio();
  const createUrl = vi.spyOn(URL, 'createObjectURL');
  const bridge = new MediaSessionBridge();
  expect(elements).toHaveLength(1);
  expect(elements[0].loop).toBe(true);
  const blob = createUrl.mock.calls[0][0];
  if (!(blob instanceof Blob)) throw new Error('Expected a WAV blob');
  const pcm = new Uint8Array(await blob.slice(44).arrayBuffer());
  expect(pcm).toHaveLength(64000);
  expect(pcm.every((sample) => sample === 128)).toBe(true);
  bridge.syncPosition(45);
  expect(elements[0].currentTime).toBe(0);
  bridge.dispose();
});

test('desktop mirrors the track duration and position in one silent element for Touch Bar', async () => {
  const elements = installAudio();
  const createUrl = vi.spyOn(URL, 'createObjectURL');
  const bridge = new MediaSessionBridge({ duration: 137 });
  expect(elements).toHaveLength(1);
  const blob = createUrl.mock.calls[0][0];
  if (!(blob instanceof Blob)) throw new Error('Expected a WAV blob');
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const view = new DataView(bytes.buffer);
  expect(view.getUint32(40, true) / view.getUint32(24, true)).toBe(137);
  expect(bytes.subarray(44).every((sample) => sample === 128)).toBe(true);
  bridge.syncPosition(114);
  expect(elements[0].currentTime).toBe(114);
  await bridge.play();
  expect(bridge.paused).toBe(false);
  bridge.pause();
  expect(bridge.paused).toBe(true);
  bridge.dispose();
});
