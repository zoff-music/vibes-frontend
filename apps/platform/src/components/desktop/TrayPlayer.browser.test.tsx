import { renderToString } from 'preact-render-to-string';
import { afterEach, expect, it } from 'vitest';
import '../../index.css';
import { TrayPlayer } from './TrayPlayer';

const root = document.createElement('div');
const html = document.documentElement;
const initialClasses = html.className;

afterEach(() => {
  root.remove();
  html.className = initialClasses;
});

function getControl(id: string) {
  const node = root.querySelector<HTMLElement>(`#${id}`);
  if (!node) throw new Error(`Missing tray control ${id}`);
  return node;
}

it('renders the tray controls and their theme styles without mounting a client app', () => {
  const document = new DOMParser().parseFromString(
    renderToString(<TrayPlayer />),
    'text/html',
  );
  root.replaceChildren(...document.body.children);
  window.document.body.append(root);
  const empty = getControl('empty');
  const track = getControl('track');
  expect(track.offsetHeight).toBe(0);
  expect(empty.offsetHeight).toBeGreaterThan(0);
  empty.hidden = true;
  track.hidden = false;
  expect(track.offsetHeight).toBeGreaterThan(0);
  expect(getControl('cover').offsetWidth).toBe(64);
  expect(getControl('volume')).toBeInstanceOf(HTMLInputElement);
  expect(getControl('position').parentElement?.role).toBe('progressbar');
  expect(getControl('pause').hidden).toBe(true);
  expect(getControl('muted').hidden).toBe(true);
  expect(
    Array.from(
      track.querySelectorAll('button'),
      (button) => button.dataset.command,
    ),
  ).toEqual(['open', 'play-pause', 'next', 'mute']);

  const play = getControl('playback');
  html.classList.remove('dark');
  html.classList.add('theme-light');
  const light = getComputedStyle(play).backgroundColor;
  const duration = getComputedStyle(play).transitionDuration;
  expect(duration).not.toBe('0s');
  expect(play.offsetWidth).toBe(36);
  html.classList.replace('theme-light', 'dark');
  for (const animation of play.getAnimations()) animation.finish();
  expect(getComputedStyle(play).backgroundColor).not.toBe(light);
  expect(getComputedStyle(play).transitionDuration).toBe(duration);
  expect(play.offsetWidth).toBe(36);
});
