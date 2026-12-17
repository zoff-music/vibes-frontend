import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it, onTestFinished } from 'vitest';
import { request } from './launcher';

async function listen(reply: string) {
  const dir = await mkdtemp(join(tmpdir(), 'zoff-'));
  const socket = join(dir, 'test.sock');
  const received: string[] = [];
  const server = createServer((client) => {
    client.setEncoding('utf8');
    let line = '';
    client.on('data', (data: string) => {
      line += data;
      if (!line.endsWith('\n')) return;
      received.push(line);
      client.write(reply.slice(0, 5));
      client.end(`${reply.slice(5)}\n`);
    });
  });
  onTestFinished(async () => {
    server.close();
    await rm(dir, { recursive: true, force: true });
  });
  server.listen(socket);
  await once(server, 'listening');
  return { socket, received };
}

describe.skipIf(process.platform === 'win32')('Raycast launcher client', () => {
  it('keeps punctuation, newlines, and Unicode inside a single search argument', async () => {
    const item = {
      id: 'selection',
      title: 'Björk',
      publisher: 'Artist',
      source: 'youtube',
      duration: '3:12',
    };
    const reply = { room: 'Friends', items: [item] };
    const { socket, received } = await listen(JSON.stringify(reply));
    const query = 'Björk "jazz" & live\n["skip"]';
    expect(await request(['search', query, 'youtube'], socket)).toEqual(reply);
    expect(received).toEqual([
      `${JSON.stringify(['search', query, 'youtube'])}\n`,
    ]);
  });

  it('reads the active room and exposes only supported sources', async () => {
    const room = { room: 'Cinema', sources: ['youtube'] };
    const { socket } = await listen(
      JSON.stringify({ ...room, unexpected: true }),
    );
    expect(await request(['status'], socket)).toEqual(room);
  });

  it('returns the actual result of queue and skip actions', async () => {
    const { socket, received } = await listen('{"message":"Vote added"}');
    expect(await request(['add', 'selection'], socket)).toEqual({
      message: 'Vote added',
    });
    expect(await request(['skip'], socket)).toEqual({ message: 'Vote added' });
    expect(received).toEqual(['["add","selection"]\n', '["skip"]\n']);
  });

  it.each([
    'not JSON',
    '{"room":"Friends","sources":["invalid"]}',
    '{"items":[{}]}',
  ])('rejects malformed responses (%s)', async (bad) => {
    const { socket } = await listen(bad);
    expect(await request(['status'], socket)).toHaveProperty('error');
  });

  it('distinguishes a missing app from a room error', async () => {
    const { socket } = await listen('{"error":"Join a room first."}');
    expect(await request(['skip'], socket)).toEqual({
      error: 'Join a room first.',
    });
    expect(await request(['skip'], `${socket}.absent`)).toEqual({
      error: expect.stringContaining('Open'),
    });
  });
});
