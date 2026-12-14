import { afterEach, expect, it, vi } from 'vitest';
import { routePrefetch } from './routePrefetch';

afterEach(() => vi.unstubAllGlobals());

it.each([
  { saveData: true, effectiveType: '4g' },
  { effectiveType: '2g' },
  { effectiveType: 'slow-2g' },
])('waits for intent with %o', (connection) => {
  vi.stubGlobal('navigator', { connection });
  expect(routePrefetch()).toBe('intent');
});

it('warms visible routes with normal connectivity or no connection API', () => {
  vi.stubGlobal('navigator', { connection: { effectiveType: '4g' } });
  expect(routePrefetch()).toBe('viewport');
  vi.stubGlobal('navigator', {});
  expect(routePrefetch()).toBe('viewport');
});
