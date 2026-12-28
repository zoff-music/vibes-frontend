import { safeWrap } from '@vibes/shared';
import { dominantArtworkHue } from '@vibes/ui/shared';

const sampleSize = 32;
const rgbaLength = sampleSize * sampleSize * 4;

// Only the isolated WebView can draw the image. Keep the hue calculation in
// shared UI so the native and DOM palettes use the same algorithm.
export function buildSamplerHtml(thumbnailUrl: string): string {
  const url = JSON.stringify(thumbnailUrl).replaceAll('<', '\\u003c');
  return `<!doctype html><meta charset="utf-8"><canvas width="${sampleSize}" height="${sampleSize}"></canvas>
<script>
  const url = ${url};
  const post = pixels => window.ReactNativeWebView.postMessage(JSON.stringify({ url, pixels }));
  const image = new Image();
  image.crossOrigin = 'anonymous';
  image.onerror = () => post(null);
  window.addEventListener('error', () => post(null), { once: true });
  image.onload = () => {
    const canvas = document.querySelector('canvas');
    const context = canvas.getContext('2d');
    if (!context) return post(null);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    post(Array.from(context.getImageData(0, 0, canvas.width, canvas.height).data));
  };
  image.src = url;
</script>`;
}

export function readArtworkHue(message: string, thumbnailUrl: string) {
  const [error, data] = safeWrap<unknown>(() => JSON.parse(message));
  if (
    error ||
    !data ||
    typeof data !== 'object' ||
    !('url' in data) ||
    data.url !== thumbnailUrl ||
    !('pixels' in data)
  ) {
    return undefined;
  }

  const { pixels } = data;
  if (pixels === null) return null;
  if (
    !Array.isArray(pixels) ||
    pixels.length !== rgbaLength ||
    !pixels.every(
      (value: unknown) =>
        typeof value === 'number' &&
        Number.isInteger(value) &&
        value >= 0 &&
        value <= 255,
    )
  ) {
    return undefined;
  }

  return dominantArtworkHue(new Uint8ClampedArray(pixels));
}
