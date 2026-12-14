import { afterEach, expect, it, vi } from 'vitest';
import activateStylesheet from './activate-stylesheet.js?raw';
import { waitForCriticalStylesheet } from './criticalStylesheet';

function pendingSheet() {
  // No rel so we can control the timing without making a network request.
  const link = document.createElement('link');
  link.dataset.criticalStylesheet = '';
  link.media = 'print';
  const script = document.createElement('script');
  script.textContent = activateStylesheet;
  document.head.append(link, script);
  script.remove();
  return link;
}

afterEach(() => {
  document.querySelector('link[data-critical-stylesheet]')?.remove();
  vi.useRealTimers();
});

it('does not delay pages without deferred styles or an already loaded sheet', async () => {
  vi.useFakeTimers();
  await waitForCriticalStylesheet();
  const link = pendingSheet();
  const sheet = new CSSStyleSheet();
  Object.defineProperty(link, 'sheet', { value: sheet });
  await waitForCriticalStylesheet();
  expect(vi.getTimerCount()).toBe(0);
});

it('lets the full stylesheet finish before hydration on a normal load', async () => {
  vi.useFakeTimers();
  const link = pendingSheet();
  link.href = 'https://assets.example.com/assets/abc.css';
  const ready = vi.fn();
  const waiting = waitForCriticalStylesheet().then(ready);
  await vi.advanceTimersByTimeAsync(50);
  expect(ready).not.toHaveBeenCalled();
  Object.defineProperty(link, 'sheet', { value: new CSSStyleSheet() });
  link.dispatchEvent(new Event('load'));
  await waiting;
  expect(ready).toHaveBeenCalledOnce();
  expect(link.href).toBe('https://assets.example.com/assets/abc.css');
  expect(link.media).toBe('all');
  expect(vi.getTimerCount()).toBe(0);
});

it.each(['before', 'during', 'with an empty sheet before'] as const)(
  'recovers when the asset host fails %s startup',
  async (timing) => {
    vi.useFakeTimers();
    const link = pendingSheet();
    link.href = 'https://assets.example.com/assets/abc.css';
    if (timing === 'with an empty sheet before') {
      Object.defineProperty(link, 'sheet', { value: new CSSStyleSheet() });
    }
    if (timing !== 'during') link.dispatchEvent(new Event('error'));
    const ready = vi.fn();
    void waitForCriticalStylesheet().then(ready);
    if (timing === 'during') link.dispatchEvent(new Event('error'));
    await vi.advanceTimersByTimeAsync(0);
    expect(ready).toHaveBeenCalledOnce();
    expect(link.href).toBe(new URL('/assets/abc.css', location.origin).href);
    expect(link.media).toBe('all');
    expect(vi.getTimerCount()).toBe(0);
  },
);

it.each(['/assets/local.css', 'https://assets.example.com/assets/local.css'])(
  'unblocks the controls even if %s never fires either event',
  async (href) => {
    vi.useFakeTimers();
    const link = pendingSheet();
    link.href = href;
    const ready = vi.fn();
    void waitForCriticalStylesheet().then(ready);
    await vi.advanceTimersByTimeAsync(1000);
    expect(ready).toHaveBeenCalledOnce();
    expect(link.getAttribute('href')).toBe('/assets/local.css');
    expect(link.media).toBe('all');
    link.dispatchEvent(new Event('load'));
    await vi.advanceTimersByTimeAsync(0);
    expect(ready).toHaveBeenCalledOnce();
  },
);
