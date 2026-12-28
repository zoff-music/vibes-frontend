export interface AdaptiveNativePalette {
  accent: string;
  background: string;
  border: string;
  card: string;
  danger: string;
  muted: string;
  pink: string;
  surface: string;
  text: string;
}

/**
 * Weights pixels by chroma so lettering, black bars, and neutral grays do not
 * overwhelm the cover's true color. Groups adjacent hue bins across the red seam.
 */
export function dominantArtworkHue(pixels: Uint8ClampedArray): number | null {
  const weights = new Float64Array(36);
  for (let i = 0; i < pixels.length; i += 4) {
    const r = pixels[i];
    const g = pixels[i + 1];
    const b = pixels[i + 2];
    const high = Math.max(r, g, b);
    const chroma = high - Math.min(r, g, b);
    if (chroma < 20 || pixels[i + 3] < 128) continue;
    const sector =
      high === r
        ? (g - b) / chroma
        : high === g
          ? 2 + (b - r) / chroma
          : 4 + (r - g) / chroma;
    const bin = (Math.round(sector * 6) + 36) % 36;
    weights[bin] += chroma;
  }

  let best = 0;
  let hue: number | null = null;
  for (let bin = 0; bin < weights.length; bin++) {
    const score =
      weights[bin] + (weights[(bin + 35) % 36] + weights[(bin + 1) % 36]) / 2;
    if (score > best) {
      best = score;
      hue = bin * 10;
    }
  }
  return hue;
}

interface Rgb {
  red: number;
  green: number;
  blue: number;
}

function hslToRgb(hue: number, saturation: number, lightness: number): Rgb {
  const h = ((hue % 360) + 360) % 360;
  const s = Math.max(0, Math.min(100, saturation)) / 100;
  const l = Math.max(0, Math.min(100, lightness)) / 100;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;

  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 60) {
    r = c;
    g = x;
  } else if (h < 120) {
    r = x;
    g = c;
  } else if (h < 180) {
    g = c;
    b = x;
  } else if (h < 240) {
    g = x;
    b = c;
  } else if (h < 300) {
    r = x;
    b = c;
  } else {
    r = c;
    b = x;
  }

  return {
    red: Math.round((r + m) * 255),
    green: Math.round((g + m) * 255),
    blue: Math.round((b + m) * 255),
  };
}

function toHexChannel(value: number): string {
  return value.toString(16).padStart(2, '0');
}

export function hslToHex(
  hue: number,
  saturation: number,
  lightness: number,
): string {
  const { red, green, blue } = hslToRgb(hue, saturation, lightness);
  return `#${toHexChannel(red)}${toHexChannel(green)}${toHexChannel(blue)}`;
}

export function hslToRgba(
  hue: number,
  saturation: number,
  lightness: number,
  alpha: number,
): string {
  const { red, green, blue } = hslToRgb(hue, saturation, lightness);
  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
}

/**
 * Mirrors Zoff Desktop's artwork palette HSL ramps so light and dark tones keep
 * text legible independently of the photograph's brightness.
 */
export function buildAdaptiveNativePalette(
  hue: number,
  scheme: 'light' | 'dark',
): AdaptiveNativePalette {
  if (scheme === 'light') {
    return {
      accent: hslToHex(hue, 55, 34),
      background: hslToHex(hue, 38, 95),
      border: hslToRgba(hue, 18, 50, 0.3),
      card: hslToHex(hue, 35, 98),
      danger: '#d91465',
      muted: hslToHex(hue, 18, 28),
      pink: hslToHex(hue, 65, 50),
      surface: hslToHex(hue, 38, 90),
      text: hslToHex(hue, 28, 12),
    };
  }

  return {
    accent: hslToHex(hue, 75, 76),
    background: hslToHex(hue, 22, 9),
    border: hslToRgba(hue, 22, 55, 0.34),
    card: hslToHex(hue, 22, 12),
    danger: '#ff2e63',
    muted: hslToHex(hue, 20, 78),
    pink: hslToHex(hue, 75, 66),
    surface: hslToHex(hue, 27, 16),
    text: hslToHex(hue, 25, 94),
  };
}

export const defaultAdaptiveCssVariables: Record<`--${string}`, string> = {
  '--color-accent': '#00b4d4',
  '--color-primary': '#ff2e97',
  '--color-mobile-background': '#f6ebff',
  '--color-mobile-card': '#fdf7ff',
  '--color-mobile-surface': '#f2ddff',
  '--color-mobile-text': '#2a1840',
  '--color-mobile-muted': '#5b4276',
  '--color-mobile-border': 'rgba(112, 72, 140, 0.35)',
  '--color-mobile-dark-background': '#120b1e',
  '--color-mobile-dark-card': '#1a102a',
  '--color-mobile-dark-surface': '#1e1330',
  '--color-mobile-dark-text': '#e8dff5',
  '--color-mobile-dark-muted': '#bfa8d6',
  '--color-mobile-dark-border': 'rgba(112, 72, 140, 0.4)',
  '--color-native-background': '#f6ebff',
  '--color-native-card': '#fdf7ff',
  '--color-native-surface': '#f2ddff',
  '--color-native-text': '#2a1840',
  '--color-native-muted': '#5b4276',
  '--color-native-border': 'rgba(112, 72, 140, 0.35)',
  '--color-native-dark-background': '#120b1e',
  '--color-native-dark-card': '#1a102a',
  '--color-native-dark-surface': '#1e1330',
  '--color-native-dark-text': '#e8dff5',
  '--color-native-dark-muted': '#bfa8d6',
  '--color-native-dark-border': 'rgba(112, 72, 140, 0.4)',
};

export function buildAdaptiveCssVariables(
  hue: number,
  scheme: 'light' | 'dark',
): Record<`--${string}`, string> {
  const light = buildAdaptiveNativePalette(hue, 'light');
  const dark = buildAdaptiveNativePalette(hue, 'dark');
  const active = scheme === 'light' ? light : dark;

  return {
    '--color-accent': active.accent,
    '--color-primary': active.pink,
    '--color-mobile-background': light.background,
    '--color-mobile-card': light.card,
    '--color-mobile-surface': light.surface,
    '--color-mobile-text': light.text,
    '--color-mobile-muted': light.muted,
    '--color-mobile-border': light.border,
    '--color-mobile-dark-background': dark.background,
    '--color-mobile-dark-card': dark.card,
    '--color-mobile-dark-surface': dark.surface,
    '--color-mobile-dark-text': dark.text,
    '--color-mobile-dark-muted': dark.muted,
    '--color-mobile-dark-border': dark.border,
    '--color-native-background': light.background,
    '--color-native-card': light.card,
    '--color-native-surface': light.surface,
    '--color-native-text': light.text,
    '--color-native-muted': light.muted,
    '--color-native-border': light.border,
    '--color-native-dark-background': dark.background,
    '--color-native-dark-card': dark.card,
    '--color-native-dark-surface': dark.surface,
    '--color-native-dark-text': dark.text,
    '--color-native-dark-muted': dark.muted,
    '--color-native-dark-border': dark.border,
  };
}
