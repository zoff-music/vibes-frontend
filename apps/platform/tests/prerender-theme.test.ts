import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'vitest';
import { prerender, prerenderVariants } from '../server/prerender';

test.each(prerender.paths)(
  '%s ships matching SSR and hydration themes',
  async (route) => {
    for (const theme of ['auto', 'dark', 'light']) {
      for (const variant of prerenderVariants(route)) {
        const file = variant ? `${theme}.${variant}.html` : `${theme}.html`;
        const html = await readFile(
          path.join(prerender.directory, route, file),
          'utf8',
        );
        const classes = html
          .match(/<html\b[^>]* class="([^"]*)"/)?.[1]
          .split(' ');
        assert.ok(classes);
        assert.equal(classes.includes('dark'), theme === 'dark');
        assert.equal(classes.includes('theme-light'), theme === 'light');
        const json = html.match(
          /<script id="_vibes-data" type="application\/json">([^<]+)<\/script>/,
        )?.[1];
        assert.ok(json);
        const data = JSON.parse(json);
        assert.equal(data.root.theme, theme);
        if (variant) {
          // Each OS variant renders that system's download, not a generic one.
          assert.ok(json.includes(`"system":"${variant}"`), `${route} ${file}`);
        }
      }
    }
  },
);
