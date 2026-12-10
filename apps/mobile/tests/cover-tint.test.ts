import assert from 'node:assert/strict';
import {
  buildAdaptiveCssVariables,
  buildAdaptiveNativePalette,
  defaultAdaptiveCssVariables,
  dominantArtworkHue,
} from '@vibes/ui/shared';
import { describe, test } from 'vitest';

describe('adaptive cover tint palette', () => {
  test('extracts dominant chromatic hue while ignoring neutral pixels', () => {
    // 2 neutral gray pixels + 2 saturated warm orange pixels (~30deg)
    const pixels = new Uint8ClampedArray([
      128, 128, 128, 255, 20, 20, 20, 255, 255, 128, 0, 255, 240, 120, 10, 255,
    ]);
    assert.equal(dominantArtworkHue(pixels), 30);
  });

  test('returns null for fully grayscale artwork', () => {
    const grayscale = new Uint8ClampedArray([
      0, 0, 0, 255, 128, 128, 128, 255, 255, 255, 255, 255,
    ]);
    assert.equal(dominantArtworkHue(grayscale), null);
  });

  test('builds legible light and dark palettes and NativeWind CSS variables', () => {
    const light = buildAdaptiveNativePalette(210, 'light');
    const dark = buildAdaptiveNativePalette(210, 'dark');
    assert.notEqual(light.background, dark.background);
    assert.match(light.accent, /^#[0-9a-f]{6}$/);
    assert.match(dark.surface, /^#[0-9a-f]{6}$/);
    assert.match(dark.border, /^rgba\(/);

    const darkVars = buildAdaptiveCssVariables(210, 'dark');
    assert.equal(darkVars['--color-accent'], dark.accent);
    assert.equal(darkVars['--color-primary'], dark.pink);
    assert.equal(darkVars['--color-mobile-background'], light.background);
    assert.equal(darkVars['--color-mobile-dark-background'], dark.background);
    assert.equal(darkVars['--color-native-dark-card'], dark.card);
    assert.deepEqual(
      Object.keys(darkVars).sort(),
      Object.keys(defaultAdaptiveCssVariables).sort(),
    );
  });
});
