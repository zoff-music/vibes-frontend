import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { describe, test } from 'vitest';

interface Rgb {
  red: number;
  green: number;
  blue: number;
}
type Palette = Record<string, Rgb>;

type Pair = {
  text: string;
  background: string;
  // A translucent fill drawn over the background, as in `bg-primary/14`.
  overlay?: { color: string; alpha: number };
};

const AA = 4.5;
// Tailwind's pink-500, which the artwork palette leaves untinted.
const PINK_500: Rgb = { red: 246 / 255, green: 51 / 255, blue: 154 / 255 };

const LIGHT_PAIRS: Pair[] = [
  { text: '--color-on-primary', background: '--theme-primary' },
  { text: '--color-on-primary', background: '--theme-primary-muted' },
  { text: '--color-on-secondary', background: '--theme-primary-light' },
  ...['--theme-text', '--theme-text-muted', '--theme-text-subtle'].flatMap(
    (text) =>
      [
        '--theme-bg',
        '--theme-bg-paper',
        '--theme-bg-surface',
        '--theme-bg-elevated',
        '--theme-bg-hover',
      ].map((background) => ({ text, background })),
  ),
  ...['--color-pink-700', '--color-cyan-800'].flatMap((text) =>
    ['--theme-bg', '--theme-bg-surface', '--theme-bg-elevated'].map(
      (background) => ({ text, background }),
    ),
  ),
  {
    text: '--color-pink-700',
    background: '--theme-bg-surface',
    overlay: { color: '--theme-primary', alpha: 0.14 },
  },
  {
    text: '--color-pink-700',
    background: '--theme-bg-surface',
    overlay: { color: 'pink-500', alpha: 0.15 },
  },
];

const DARK_PAIRS: Pair[] = [
  { text: '--color-on-primary', background: '--theme-primary' },
  ...['--theme-text', '--theme-text-muted', '--theme-text-subtle'].flatMap(
    (text) =>
      [
        '--theme-bg',
        '--theme-bg-paper',
        '--theme-bg-surface',
        '--theme-bg-elevated',
        '--theme-bg-hover',
      ].map((background) => ({ text, background })),
  ),
  ...['--theme-primary', '--theme-primary-light'].flatMap((text) =>
    [
      '--theme-bg',
      '--theme-bg-paper',
      '--theme-bg-surface',
      '--theme-bg-elevated',
    ].map((background) => ({ text, background })),
  ),
];

const hslToRgb = (hue: number, saturation: number, lightness: number): Rgb => {
  const s = saturation / 100;
  const l = lightness / 100;
  const a = s * Math.min(l, 1 - l);
  const channel = (n: number): number => {
    const k = (n + hue / 30) % 12;
    return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  return { red: channel(0), green: channel(8), blue: channel(4) };
};

const linear = (value: number) =>
  value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;

const luminance = ({ red, green, blue }: Rgb): number =>
  0.2126 * linear(red) + 0.7152 * linear(green) + 0.0722 * linear(blue);

const contrast = (a: Rgb, b: Rgb): number => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
};

const blend = (top: Rgb, alpha: number, under: Rgb): Rgb => ({
  red: top.red * alpha + under.red * (1 - alpha),
  green: top.green * alpha + under.green * (1 - alpha),
  blue: top.blue * alpha + under.blue * (1 - alpha),
});

const readBlock = (css: string, selector: string): string => {
  const start = css.indexOf(`${selector} {`);
  assert.ok(start >= 0, `${selector} is missing from player.css`);
  return css.slice(start, css.indexOf('}', start));
};

// Collects every opaque `name: hsl(var(--cover-hue) S% L%)` in a block.
const readTones = (block: string): Map<string, [number, number]> => {
  const tones = new Map<string, [number, number]>();
  const pattern =
    /(--[\w-]+):\s*hsl\(var\(--cover-hue\)\s+([\d.]+)%\s+([\d.]+)%\)/g;
  for (const [, name, saturation, lightness] of block.matchAll(pattern)) {
    tones.set(name, [Number(saturation), Number(lightness)]);
  }
  return tones;
};

const resolve = (palette: Palette, name: string): Rgb => {
  if (name === 'pink-500') return PINK_500;
  const color = palette[name];
  assert.ok(color, `${name} is not an opaque artwork palette colour`);
  return color;
};

const lowestContrast = (
  tones: Map<string, [number, number]>,
  pair: Pair,
): { ratio: number; hue: number } => {
  let lowest = { ratio: Number.POSITIVE_INFINITY, hue: 0 };
  for (let hue = 0; hue < 360; hue++) {
    const palette: Palette = {};
    for (const [name, [saturation, lightness]] of tones) {
      palette[name] = hslToRgb(hue, saturation, lightness);
    }
    const base = resolve(palette, pair.background);
    const background = pair.overlay
      ? blend(resolve(palette, pair.overlay.color), pair.overlay.alpha, base)
      : base;
    const ratio = contrast(resolve(palette, pair.text), background);
    if (ratio < lowest.ratio) lowest = { ratio, hue };
  }
  return lowest;
};

const label = (pair: Pair): string => {
  const overlay = pair.overlay
    ? ` + ${pair.overlay.color}/${pair.overlay.alpha * 100}`
    : '';
  return `${pair.text} on ${pair.background}${overlay}`;
};

const css = await readFile(
  new URL(import.meta.resolve('@vibes/tailwind/player.css')),
  'utf8',
);
const light = readTones(readBlock(css, ':root[data-artwork-palette]'));
const dark = new Map([
  ...light,
  ...readTones(readBlock(css, ':root[data-artwork-palette].dark')),
]);

describe('artwork palette keeps WCAG AA text contrast on every hue', () => {
  test.each(LIGHT_PAIRS.map((pair) => [label(pair), pair] as const))(
    'light: %s',
    (_, pair) => {
      const { ratio, hue } = lowestContrast(light, pair);
      assert.ok(ratio >= AA, `${ratio.toFixed(2)}:1 at hue ${hue}`);
    },
  );

  test.each(DARK_PAIRS.map((pair) => [label(pair), pair] as const))(
    'dark: %s',
    (_, pair) => {
      const { ratio, hue } = lowestContrast(dark, pair);
      assert.ok(ratio >= AA, `${ratio.toFixed(2)}:1 at hue ${hue}`);
    },
  );
});
