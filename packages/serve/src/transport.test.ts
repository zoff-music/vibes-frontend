import assert from 'node:assert/strict';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { createRequestHandler } from '@kasperrt/smolter/utils/http';
import express from 'express';
import { afterEach, test, vi } from 'vitest';

test('path-hosted applications retain their data endpoint and mutation body', async (t) => {
  const app = express();

  for (const prefix of ['/admin', '']) {
    app.use(
      prefix || '/',
      createRequestHandler({
        namespace: '_vibes',
        entry: `${prefix}/assets/entry.js`,
        dataEndpoint: `${prefix}/_vibes`,
        build: {
          default: () => new Response('document'),
          handleDataRequest: async (request) =>
            Response.json({
              application: prefix || 'platform',
              path: new URL(request.url).pathname,
              method: request.method,
              body: request.method !== 'GET' ? await request.text() : '',
            }),
        },
      }),
    );
  }

  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.onTestFinished(() => {
    server.close();
  });
  const origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

  for (const [prefix, path] of [
    ['/admin', '/admin/test'],
    ['', '/test'],
    ['', '/remotes/join'],
    ['', '/embed/lounge'],
  ] as const) {
    for (const method of ['GET', 'POST', 'PATCH']) {
      const response = await fetch(`${origin}${prefix}/_vibes?url=${path}`, {
        method,
        ...(method !== 'GET' && { body: 'intent=test' }),
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      });

      assert.deepEqual(await response.json(), {
        application: prefix || 'platform',
        path,
        method,
        body: method === 'GET' ? '' : 'intent=test',
      });
      assert.equal(response.headers.get('cache-control'), 'private, no-store');
    }
  }
});

test('suffix transport coexists with explicit endpoints on one origin', async (t) => {
  const app = express();
  for (const prefix of ['/admin', '']) {
    app.use(
      prefix || '/',
      createRequestHandler({
        namespace: '_vibes',
        entry: `${prefix}/assets/entry.js`,
        dataEndpoint: `${prefix}/_vibes`,
        build: {
          default: () => new Response('document'),
          handleDataRequest: async (request) => {
            if (request.headers.get('cookie') !== 'fixture-session=1') {
              return new Response('Unauthorized', { status: 401 });
            }
            const url = new URL(request.url);
            return Response.json({
              application: prefix || 'platform',
              path: url.pathname,
              tags: url.searchParams.getAll('tag'),
              body: request.method === 'GET' ? '' : await request.text(),
            });
          },
        },
      }),
    );
  }
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.onTestFinished(() => {
    server.close();
  });
  const origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  for (const prefix of ['/admin', '']) {
    for (const path of [
      `${prefix}/`,
      `${prefix}/users`,
      `${prefix}/users/`,
      `${prefix}/resources/profiles`,
      ...(prefix ? [] : ['/remotes/join', '/embed/lounge']),
    ]) {
      for (const method of ['GET', 'POST', 'PATCH', 'DELETE']) {
        const suffix = `${path}.___vibes?tag=first&tag=second`;
        const response = await fetch(`${origin}${suffix}`, {
          method,
          headers: {
            Cookie: 'fixture-session=1',
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          ...(method !== 'GET' && { body: 'name=a%26b&name=c' }),
        });
        assert.equal(response.status, 200, suffix);
        assert.equal(
          response.headers.get('cache-control'),
          'private, no-store',
        );
        assert.deepEqual(await response.json(), {
          application: prefix || 'platform',
          path,
          tags: ['first', 'second'],
          body: method === 'GET' ? '' : 'name=a%26b&name=c',
        });
      }
      const unauthorized = await fetch(`${origin}${path}.___vibes`);
      assert.equal(unauthorized.status, 401);
      assert.equal(
        unauthorized.headers.get('cache-control'),
        'private, no-store',
      );
    }
    const document = await fetch(`${origin}${prefix}/users`);
    assert.equal(await document.text(), 'document');
  }
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});
