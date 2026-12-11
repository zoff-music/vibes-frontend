import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { chromium } from 'playwright';
import { test } from 'vitest';

async function bundle() {
  const result = await build({
    stdin: {
      contents: `
        import { keepWindowTitle } from './apps/platform/src/utils/windowTitle';
        import { startDesktopWindow } from './apps/platform/src/utils/desktopStart';
        window.keepWindowTitle = keepWindowTitle;
        window.startDesktopWindow = startDesktopWindow;
      `,
      resolveDir: process.cwd(),
      loader: 'ts',
    },
    bundle: true,
    write: false,
    format: 'iife',
    alias: { react: 'preact/compat', 'react-dom': 'preact/compat' },
    define: { 'process.env.NODE_ENV': '"test"' },
  });
  return result.outputFiles[0].text;
}

test('two shells keeping different window titles cannot freeze the page', async (context) => {
  const script = await bundle();
  const browser = await chromium.launch({ headless: true });
  context.onTestFinished(() => browser.close());
  const page = await browser.newPage();
  await page.route('https://desktop.test/**', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><head><title>Zoff</title></head><body></body>',
    }),
  );
  await page.goto('https://desktop.test/library');
  await page.addScriptTag({ content: script });

  // The Library shell and the room's shell both keep a title, and route
  // metadata writes its own. Before, each wrote over the other forever.
  const title = await page.evaluate(async () => {
    window.keepWindowTitle('Discover');
    window.keepWindowTitle('Zoff');
    document.title = 'electro · Zoff';
    window.keepWindowTitle('  electro  ');
    await new Promise((resolve) => setTimeout(resolve, 50));
    return document.title;
  });
  assert.equal(title, 'electro');
});

test('a fresh desktop window opens in the last room, unless the last start froze', async (context) => {
  const script = await bundle();
  const browser = await chromium.launch({ headless: true });
  context.onTestFinished(() => browser.close());
  const page = await browser.newPage({
    userAgent: 'Mozilla/5.0 ZoffDesktop/0.1.19',
  });
  await page.route('https://desktop.test/**', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><body></body>',
    }),
  );
  const start = async (path: string) => {
    await page.goto(`https://desktop.test${path}`);
    await page.addScriptTag({ content: script });
    return page.evaluate(() => {
      window.startDesktopWindow();
      return location.pathname + location.search;
    });
  };

  await page.goto('https://desktop.test/library');
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('zoff:room-reminder', 'electro');
  });

  // Rejoin is on by default on desktop.
  assert.equal(await start('/library'), '/electro');
  assert.equal(
    await page.evaluate(() => localStorage.getItem('zoff-auto-rejoin')),
    JSON.stringify({ state: { enabled: true }, version: 0 }),
  );

  // The previous start never finished: open on Library.
  assert.equal(await start('/library'), '/library');

  // A start that ran for a while counts as finished.
  await page.evaluate(() => localStorage.removeItem('zoff-desktop-starting'));
  assert.equal(await start('/library'), '/electro');

  // A safe start from the native "Reopen in Library" stays on Library.
  await page.evaluate(() => localStorage.removeItem('zoff-desktop-starting'));
  assert.equal(await start('/library?safe'), '/library');

  // Explicit pages and a switched-off setting are left alone.
  await page.evaluate(() => localStorage.removeItem('zoff-desktop-starting'));
  assert.equal(await start('/library?tab=recent'), '/library?tab=recent');
  await page.evaluate(() => {
    localStorage.removeItem('zoff-desktop-starting');
    localStorage.setItem(
      'zoff-auto-rejoin',
      JSON.stringify({ state: { enabled: false }, version: 0 }),
    );
  });
  assert.equal(await start('/library'), '/library');
});

declare global {
  interface Window {
    keepWindowTitle: (title: string) => void;
    startDesktopWindow: () => void;
  }
}
