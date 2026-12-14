import { afterEach, expect, it, vi } from 'vitest';
import entryFallback from './entry-fallback.js?raw';

const fixture = document.createElement('div');
const external = 'https://assets.example.test/assets/Cmbb1Yp7.js';

function watchEntry(src = external) {
  vi.useFakeTimers();
  const entry = document.createElement('script');
  entry.type = 'module';
  entry.nonce = 'test-nonce';
  // Exercise the actual inline script without requesting a remote bundle.
  vi.spyOn(entry, 'src', 'get').mockReturnValue(src);
  const replace = vi.spyOn(entry, 'replaceWith').mockImplementation(() => {});
  const guard = document.createElement('script');
  guard.textContent = entryFallback;
  document.body.append(fixture);
  fixture.append(entry, guard);
  return { entry, replace };
}

afterEach(() => {
  fixture.replaceChildren();
  fixture.remove();
  delete document.documentElement.dataset.zoffStarted;
  vi.useRealTimers();
});

it.each(['error', 'timeout'])(
  'retries the hashed entry once after %s',
  (cause) => {
    const { entry, replace } = watchEntry();
    if (cause === 'error') entry.dispatchEvent(new Event('error'));
    else vi.advanceTimersByTime(4000);
    expect(replace).toHaveBeenCalledOnce();
    const local = replace.mock.calls[0]?.[0];
    expect(local).toBeInstanceOf(HTMLScriptElement);
    expect(local).toMatchObject({
      type: 'module',
      nonce: entry.nonce,
      src: new URL('/assets/Cmbb1Yp7.js', location.origin).href,
    });
    entry.dispatchEvent(new Event('error'));
    vi.runAllTimers();
    expect(replace).toHaveBeenCalledOnce();
  },
);

it('leaves a successful entry alone', () => {
  const { entry, replace } = watchEntry();
  entry.dispatchEvent(new Event('load'));
  expect(vi.getTimerCount()).toBe(0);
  expect(replace).not.toHaveBeenCalled();
});

it('does not start a second copy while the first one is mounting', () => {
  const { replace } = watchEntry();
  document.documentElement.dataset.zoffStarted = 'true';
  vi.advanceTimersByTime(4000);
  expect(replace).not.toHaveBeenCalled();
});

it.each([
  new URL('/assets/abc.js', location.origin).href,
  'https://assets.example.test/not-a-bundle.js',
  'https://assets.example.test/assets/nested/script.js',
])('does not retry %s', (src) => {
  const { entry, replace } = watchEntry(src);
  entry.dispatchEvent(new Event('error'));
  vi.advanceTimersByTime(4000);
  expect(replace).not.toHaveBeenCalled();
});
