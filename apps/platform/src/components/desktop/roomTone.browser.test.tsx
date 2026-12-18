import { render } from 'preact';
import { afterEach, beforeEach, expect, it } from 'vitest';
import '../../index.css';
import { roomTone } from '@vibes/ui/web';

let root: HTMLDivElement;
beforeEach(() => {
  root = document.createElement('div');
  document.body.append(root);
});
afterEach(() => {
  render(null, root);
  root.remove();
  document.documentElement.classList.remove('theme-light', 'dark');
});

// Let the browser composite the actual translucent badge colours in sRGB.
function luminance(...layers: string[]) {
  const context = document.createElement('canvas').getContext('2d');
  if (!context) throw new Error('Missing canvas context');
  for (const layer of layers) {
    context.fillStyle = layer;
    context.fillRect(0, 0, 1, 1);
  }
  const [r, g, b] = Array.from(
    context.getImageData(0, 0, 1, 1).data,
    (byte) => {
      const value = byte / 255;
      return value <= 0.04045
        ? value / 12.92
        : ((value + 0.055) / 1.055) ** 2.4;
    },
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

it.each(['theme-light', 'dark'])(
  'keeps small text and room badges at AA contrast in %s',
  (theme) => {
    document.documentElement.classList.add(theme);
    for (const surface of [
      'bg-theme',
      'bg-theme-surface',
      'bg-theme-elevated',
    ]) {
      root.className = surface;
      render(
        <>
          <span className="text-theme-subtle">zoff.me/</span>
          <span className={roomTone('MUSIC')}>Music</span>
          <span className={roomTone('WATCH')}>Watch</span>
        </>,
        root,
      );
      const backdrop = getComputedStyle(root).backgroundColor;
      for (const label of root.children) {
        const { color, backgroundColor } = getComputedStyle(label);
        const background = luminance(backdrop, backgroundColor);
        const foreground = luminance(backdrop, backgroundColor, color);
        const ratio =
          (Math.max(foreground, background) + 0.05) /
          (Math.min(foreground, background) + 0.05);
        expect(
          ratio,
          `${label.textContent} on ${surface}`,
        ).toBeGreaterThanOrEqual(4.5);
      }
    }
  },
);
