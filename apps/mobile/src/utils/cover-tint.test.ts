import { describe, expect, it } from 'vitest';
import { buildSamplerHtml, readArtworkHue } from './cover-tint';

const url = 'https://example.org/cover.jpg';
const pixels = Array.from({ length: 32 * 32 * 4 }, (_, index) =>
  index % 4 === 1 ? 128 : index % 4 === 2 ? 0 : 255,
);

describe('cover tint sampling', () => {
  it('keeps the thumbnail address inside the script string', () => {
    const thumbnail = `${url}?title="</script><b>hello</b>&artist=Å`;
    const html = buildSamplerHtml(thumbnail);
    expect(html.match(/<\/script>/gi)).toHaveLength(1);
    const value = html.match(/const url = (.+);/)?.[1];
    expect(JSON.parse(value ?? 'null')).toBe(thumbnail);
  });

  it('uses the shared hue calculation for a complete sample', () => {
    expect(readArtworkHue(JSON.stringify({ url, pixels }), url)).toBe(30);
    expect(
      readArtworkHue(JSON.stringify({ url, pixels: null }), url),
    ).toBeNull();
  });

  it('ignores stale, malformed and out-of-range WebView messages', () => {
    expect(
      readArtworkHue(JSON.stringify({ url, pixels }), `${url}?next`),
    ).toBeUndefined();
    for (const message of [
      'not JSON',
      'null',
      JSON.stringify({ url }),
      JSON.stringify({ url, pixels: [0, 0, 0, 255] }),
      JSON.stringify({ url, pixels: [...pixels.slice(1), 256] }),
      JSON.stringify({ url, pixels: [...pixels.slice(1), '1'] }),
    ]) {
      expect(readArtworkHue(message, url)).toBeUndefined();
    }
  });
});
