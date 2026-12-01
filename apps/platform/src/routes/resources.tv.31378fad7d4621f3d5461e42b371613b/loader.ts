import { createHash } from 'node:crypto';
import type { LoaderFunctionArgs } from '@kasperrt/smolter/preact';
import { tvPlayerQuerySchema } from '@vibes/models';
import { safeParse } from 'valibot';

import playerStyles from './player.css?raw';

const playerStylesHash = createHash('sha256')
  .update(playerStyles)
  .digest('base64');

export function loader({ request }: LoaderFunctionArgs): Response {
  const query = new URL(request.url).searchParams;
  const result = safeParse(tvPlayerQuerySchema, {
    video: query.get('video'),
    start: query.get('start') ?? 0,
  });

  if (
    !result.success ||
    query.getAll('video').length !== 1 ||
    query.getAll('start').length > 1
  ) {
    return new Response('Invalid video ID or start time.', {
      status: 400,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }

  const { video, start } = result.output;
  // No hydration or player proxy: YouTube is embedded by this HTTPS document.
  // Inline the tiny stylesheet with a CSP SHA-256 hash so this server-only
  // resource never depends on an external client asset manifest entry.
  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="referrer" content="strict-origin-when-cross-origin">
  <title>Zoff TV player</title>
  <style>${playerStyles}</style>
</head>
<body>
  <iframe title="YouTube player" src="https://www.youtube.com/embed/${video}?autoplay=${query.get('autoplay') === '0' ? '0' : '1'}&amp;controls=1&amp;playsinline=1&amp;rel=0&amp;start=${start}" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen></iframe>
</body>
</html>`;

  return new Response(html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'X-Robots-Tag': 'noindex, nofollow',
      // This public player must allow file: ancestors with opaque origins.
      // frame-ancestors * does not allow those, so omit that directive here.
      'Content-Security-Policy': `default-src 'none'; style-src 'sha256-${playerStylesHash}'; frame-src https://www.youtube.com; base-uri 'none'; form-action 'none'`,
    },
  });
}
