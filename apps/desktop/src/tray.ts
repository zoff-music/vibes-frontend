import { Channel, invoke } from '@tauri-apps/api/core';
import {
  playlistItemWebpThumbnail,
  resolvePlaylistItemThumbnail,
} from '@vibes/shared/constants';
import { safeWrapAsync } from '@vibes/shared/wrap';

// A DOM binding for the pre-rendered popover. Rust owns the playing window,
// its time anchor, permission checks and the lifetime of the progress clock.
interface Track {
  title: string;
  roomName: string | null;
  publisher: string | null;
  thumbnailUrl: string | null;
  durationMs: number;
  volume: number;
  isPlaying: boolean;
  canPlay: boolean;
  canSkip: boolean;
}
interface Progress {
  elapsed: string;
  duration: string;
  seconds: number;
  total: number;
  fraction: number;
}
type TrayEvent =
  { kind: 'track'; data: Track | null } | { kind: 'progress'; data: Progress };

function element<T extends HTMLElement = HTMLElement>(id: string) {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing tray control ${id}`);
  return node as T;
}

function label(button: HTMLButtonElement, text: string) {
  button.title = text;
  button.setAttribute('aria-label', text);
}

function coverBinding() {
  const image = element<HTMLImageElement>('cover');
  let last: string | undefined;
  let fallback = '';
  let webp: string | undefined;
  const failed = () => {
    if (webp && image.src === webp) {
      webp = undefined;
      image.src = fallback;
    }
  };
  image.onerror = failed;
  image.onload = () => {
    if (webp && image.naturalWidth === 120 && image.naturalHeight === 90) {
      failed();
    } else {
      image.classList.remove('opacity-0');
    }
  };
  return (source: string | null) => {
    const url = source ?? '';
    if (url === last) return;
    last = url;
    webp = playlistItemWebpThumbnail(url);
    fallback = resolvePlaylistItemThumbnail(url);
    image.classList.add('opacity-0');
    image.src = webp ?? fallback;
  };
}

function bindTray() {
  const panel = document.querySelector('main');
  if (!panel) return;
  const command = (command: string) => {
    void safeWrapAsync(invoke('tray_command', { command }));
  };
  const play = element<HTMLButtonElement>('playback');
  const skip = element<HTMLButtonElement>('skip');
  const mute = element<HTMLButtonElement>('mute');
  const volume = element<HTMLInputElement>('volume');
  const cover = coverBinding();
  const progress = element('position').parentElement;
  const showVolume = (level: number) => {
    volume.value = String(level);
    volume.setAttribute('aria-valuetext', `${level} percent`);
    element('volume-fill').style.clipPath = `inset(0 ${100 - level}% 0 0)`;
    label(mute, level === 0 ? 'Unmute' : 'Mute');
    element('muted').hidden = level !== 0;
    element('audible').hidden = level === 0;
  };
  const onState = new Channel<TrayEvent>();
  onState.onmessage = (event) => {
    if (event.kind === 'progress') {
      const state = event.data;
      element('elapsed').textContent = state.elapsed;
      element('duration').textContent = state.duration;
      element('position').style.transform = `scaleX(${state.fraction})`;
      progress?.setAttribute('aria-valuenow', String(state.seconds));
      progress?.setAttribute('aria-valuemax', String(state.total));
      return;
    }
    const state = event.data;
    element('track').hidden = !state;
    element('empty').hidden = Boolean(state);
    if (!state) return;
    element('title').textContent = state.title;
    element('artist').textContent = state.publisher || state.roomName;
    cover(state.thumbnailUrl);
    element('progress').hidden = state.durationMs <= 0;
    play.disabled = !state.canPlay;
    label(play, state.isPlaying ? 'Pause' : 'Play');
    element('play').hidden = state.isPlaying;
    element('pause').hidden = !state.isPlaying;
    skip.disabled = !state.canSkip;
    const skipLabel = state.canSkip ? 'Skip' : 'Skipping is off in this room';
    skip.setAttribute('aria-label', skipLabel);
    element('skip-hint').title = skipLabel;
    showVolume(state.volume);
  };
  panel.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    const name =
      event.target.closest<HTMLButtonElement>('button:enabled')?.dataset
        .command;
    if (name) command(name);
  });
  volume.addEventListener('input', () => {
    showVolume(volume.valueAsNumber);
    command(`volume:${volume.value}`);
  });
  let previous = 0;
  new ResizeObserver(() => {
    const height = Math.ceil(panel.getBoundingClientRect().height);
    if (height === previous) return;
    previous = height;
    void safeWrapAsync(invoke('tray_resize', { height }));
  }).observe(panel);
  void safeWrapAsync(invoke('tray_state', { onState }));
}

if (
  window.top === window &&
  location.origin === 'http://localhost:3018' &&
  location.pathname === '/tray.html'
) {
  window.addEventListener('DOMContentLoaded', bindTray, { once: true });
}
