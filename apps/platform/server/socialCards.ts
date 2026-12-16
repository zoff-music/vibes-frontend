import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

// Run explicitly when the artwork changes. No browser is needed for site builds.
const assets = new URL('../src/assets/', import.meta.url);
const font = await readFile(
  new URL(
    import.meta.resolve('@vibes/ui/shared/fonts/MSW98UI-Regular-latin.woff2'),
  ),
);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 2400, height: 1260 } });
await page.goto(new URL('social-card.svg', assets).href);
await page.evaluate(async (data) => {
  const face = new FontFace('MSW98UI', `url(data:font/woff2;base64,${data})`);
  document.fonts.add(await face.load());
  await document.fonts.ready;
}, font.toString('base64'));

// The train and phone artwork extend past their frames. Clip to each SVG's
// viewport, as the element bounding boxes include the offscreen artwork.
for (const id of ['card', 'music', 'watch', 'apps']) {
  const clip = await page
    .locator(`svg#${id}`)
    .evaluate((svg: SVGSVGElement) => ({
      x: svg.x.baseVal.value,
      y: svg.y.baseVal.value,
      width: svg.width.baseVal.value,
      height: svg.height.baseVal.value,
    }));
  await page.screenshot({
    clip,
    path: fileURLToPath(new URL(`social-${id}.png`, assets)),
  });
}
await browser.close();
