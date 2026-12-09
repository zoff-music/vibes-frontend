import { spawn } from 'node:child_process';
import { cp, mkdtemp, rm } from 'node:fs/promises';
import { get } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, expect, it } from 'vitest';

const cleanup: (() => Promise<unknown>)[] = [];
afterEach(async () => {
  for (const release of cleanup.reverse()) await release();
  cleanup.length = 0;
});

it('serves bundled assets and SSR without the checkout or system Node', async () => {
  const temp = await mkdtemp(path.join(tmpdir(), 'zoff-runtime-'));
  cleanup.push(() => rm(temp, { recursive: true, force: true }));
  const dist = path.resolve(import.meta.dirname, '../dist');
  await cp(path.join(dist, 'runtime'), path.join(temp, 'runtime'), {
    recursive: true,
  });
  await cp(path.join(dist, 'server.mjs'), path.join(temp, 'server.mjs'));
  const child = spawn(
    path.join(
      temp,
      'runtime',
      process.platform === 'win32' ? 'node.exe' : 'node',
    ),
    [path.join(temp, 'server.mjs'), path.join(temp, 'runtime')],
    {
      cwd: temp,
      env: {
        ...process.env,
        ZOFF_DESKTOP_SMOKE_TEST: '1',
        VITE_API_PROXY_TARGET: 'http://127.0.0.1:9',
      },
      stdio: ['pipe', 'pipe', 'pipe'],
    },
  );
  cleanup.push(
    () =>
      new Promise<void>((resolve) => {
        if (child.exitCode !== null || child.signalCode !== null) {
          resolve();
          return;
        }
        child.once('exit', () => resolve());
        child.kill();
      }),
  );
  const origin = await new Promise<string>((resolve, reject) => {
    let output = '';
    let errors = '';
    child.stderr.on('data', (chunk: Buffer) => {
      errors += chunk.toString();
    });
    child.stdout.on('data', (chunk: Buffer) => {
      output += chunk.toString();
      const match = /ZOFF_READY (http:\/\/localhost:\d+)/.exec(output);
      if (match) resolve(match[1]);
    });
    child.once('error', reject);
    child.once('exit', (code) =>
      reject(new Error(`Sidecar exited ${code}: ${errors}`)),
    );
  });
  const request = (pathname: string) =>
    new Promise<{ status: number; body: string }>((resolve, reject) => {
      get(`${origin}${pathname}`, (response) => {
        let body = '';
        response.on('data', (chunk: Buffer) => {
          body += chunk.toString();
        });
        response.on('end', () =>
          resolve({ status: response.statusCode ?? 0, body }),
        );
      }).on('error', reject);
    });
  const manifest = await request('/_vibes-manifest.json');
  expect(manifest.status).toBe(200);
  const page = await request('/discovery/apps');
  expect(page.status).toBe(200);
  expect(page.body).toContain('Zoff');
}, 45000);
