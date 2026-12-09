// Weight by chroma so lettering, black bars and gray backgrounds do not
// overwhelm the cover's color. Group nearby hues across the red seam.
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
