import { expect, it } from 'vitest';
import { splitAudience } from './server';

const url = 'https://example.test/rooms/create';
const start = splitAudience('start-v1');

function request(group: string) {
  return new Request(url, {
    headers: { cookie: `other=123; __Host-zoff_group=${group}; theme=auto` },
  });
}

it('balances ten persistent groups and permutes the same audience per run', () => {
  const assignments = (run: string) => {
    const assign = splitAudience(run);
    return Array.from({ length: 10 }, (_, i) => {
      const { headers, bucket } = assign(request(String(i + 1)));
      expect(headers.has('Set-Cookie')).toBe(false);
      expect(headers.get('Cache-Control')).toBe('private, no-store');
      return bucket;
    }).join('');
  };
  const first = assignments('start-v1');
  expect(first).toBe('bbabaababa');
  expect(first.match(/a/g)).toHaveLength(5);
  expect(first.match(/b/g)).toHaveLength(5);
  expect(assignments('start-v2')).not.toBe(first);
});

it.each(['a', 'b'] as const)(
  'keeps %s through migration, reloads and stale cookies',
  (previous) => {
    const { headers, bucket } = start(new Request(url), previous);
    expect(bucket).toBe(previous);
    const stored = headers.get('Set-Cookie')?.split(';')[0];
    expect(stored).toMatch(/^__Host-zoff_group=(10|[1-9])$/);
    const reload = new Request(url, { headers: { cookie: stored ?? '' } });
    expect(start(reload).bucket).toBe(previous);
    expect(start(reload, previous === 'a' ? 'b' : 'a').bucket).toBe(previous);
    expect(start(reload).headers.has('Set-Cookie')).toBe(false);
  },
);

it.each(['0', '11', '1x', '01', '', '100'])(
  'repairs invalid group %s',
  (group) => {
    expect(start(request(group)).headers.get('Set-Cookie')).toMatch(
      /^__Host-zoff_group=(10|[1-9]);/,
    );
  },
);

it.each(['Sec-GPC', 'DNT', 'User-Agent'])(
  'respects %s even with an existing group',
  (name) => {
    const current = request('10');
    current.headers.set(name, name === 'User-Agent' ? 'ZoffDesktop' : '1');
    const { bucket, headers } = start(current, 'a');
    expect(bucket).toBe('');
    expect(headers.has('Set-Cookie')).toBe(false);
    expect(headers.get('Cache-Control')).toBe('private, no-store');
  },
);
