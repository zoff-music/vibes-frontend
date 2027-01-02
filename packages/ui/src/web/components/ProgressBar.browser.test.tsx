import '@vibes/tailwind/styles.css';
import { hydrate, render } from 'preact';
import { renderToString } from 'preact-render-to-string';
import { afterEach, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { ProgressBar } from './ProgressBar';

const root = document.createElement('div');
const html = document.documentElement;
const initialClasses = html.className;

afterEach(() => {
  render(null, root);
  root.remove();
  html.className = initialClasses;
});

it('keeps the funnel fill and accessible count through hydration and theme changes', () => {
  document.body.append(root);
  html.classList.remove('dark');
  html.classList.add('theme-light');
  const view = (count: number) => (
    <ProgressBar label="Opened room setup" max={2} value={count} />
  );
  root.innerHTML = renderToString(view(1));
  const bar = page.getByRole('progressbar', { name: 'Opened room setup' });
  const track = bar.element();
  const fill = track.children[0];
  const width = () => fill.getBoundingClientRect().width;
  const total = track.getBoundingClientRect().width;
  const light = getComputedStyle(track).backgroundColor;
  const gradient = getComputedStyle(fill).backgroundImage;
  expect(gradient).toContain('linear-gradient');
  expect(getComputedStyle(track).borderRadius).not.toBe('0px');
  expect(width()).toBeCloseTo(total / 2);
  hydrate(view(1), root);
  expect(bar.element().firstElementChild).toBe(fill);
  expect(track.getAttribute('aria-valuemax')).toBe('2');
  expect(track.getAttribute('aria-valuenow')).toBe('1');
  html.classList.replace('theme-light', 'dark');
  expect(getComputedStyle(track).backgroundColor).not.toBe(light);
  expect(getComputedStyle(fill).backgroundImage).toBe(gradient);
  render(view(0), root);
  expect(width()).toBe(0);
  render(view(2), root);
  expect(width()).toBe(total);
});

it('distinguishes an unknown download size from zero and updates in place', () => {
  document.body.append(root);
  const update = (value: number | null) =>
    render(<ProgressBar label="Update download" value={value} />, root);
  update(null);
  const bar = page.getByRole('progressbar', { name: 'Update download' });
  const track = bar.element();
  expect(track.hasAttribute('aria-valuenow')).toBe(false);
  update(0);
  expect(track.getAttribute('aria-valuenow')).toBe('0');
  update(75);
  expect(bar.element()).toBe(track);
  expect(track.getAttribute('aria-valuenow')).toBe('75');
  expect(track.getAttribute('aria-valuemax')).toBe('100');
  expect(track.children[0].getBoundingClientRect().width).toBeCloseTo(
    track.getBoundingClientRect().width * 0.75,
  );
});
