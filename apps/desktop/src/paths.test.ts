import { describe, expect, it } from 'vitest';
import { resolveDataTarget, resolveStaticPath } from './paths';

const clientDir = '/app/dist/client';

describe('resolveStaticPath', () => {
  it('resolves files inside the client build', () => {
    expect(resolveStaticPath(clientDir, '/assets/app-1a2b.js')).toBe(
      '/app/dist/client/assets/app-1a2b.js',
    );
  });

  it('keeps leading traversal inside the client build', () => {
    expect(resolveStaticPath(clientDir, '/../secret')).toBe(
      '/app/dist/client/secret',
    );
    expect(resolveStaticPath(clientDir, '/%2e%2e/%2e%2e/secret')).toBe(
      '/app/dist/client/secret',
    );
  });

  it('rejects malformed paths and null bytes', () => {
    expect(resolveStaticPath(clientDir, '/assets/%00.js')).toBeNull();
    expect(resolveStaticPath(clientDir, '/%E0%A4%A')).toBeNull();
  });
});

describe('resolveDataTarget', () => {
  it('reads same-origin targets from the data endpoint', () => {
    expect(
      resolveDataTarget(
        new URL('http://localhost:3018/_vibes?url=%2Flibrary%3Ftab%3Dsaved'),
      ),
    ).toBe('/library?tab=saved');
  });

  it('rejects absolute and protocol-relative targets', () => {
    expect(
      resolveDataTarget(
        new URL('http://localhost:3018/_vibes?url=https://example.com'),
      ),
    ).toBeUndefined();
    expect(
      resolveDataTarget(
        new URL('http://localhost:3018/_vibes?url=%2F%2Fexample.com'),
      ),
    ).toBeUndefined();
  });

  it('maps suffixed data requests to their route', () => {
    expect(
      resolveDataTarget(new URL('http://localhost:3018/electro.__vibes?x=1')),
    ).toBe('/electro?x=1');
  });

  it('ignores page requests', () => {
    expect(
      resolveDataTarget(new URL('http://localhost:3018/electro')),
    ).toBeUndefined();
  });
});
