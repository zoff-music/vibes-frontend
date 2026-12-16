import { render } from 'preact';
import { afterEach, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import '../../../index.css';
import { ListeningScene } from './ListeningScene';

const root = document.createElement('div');

afterEach(() => {
  render(null, root);
  root.remove();
});

it.each([320, 390])(
  'keeps a readable title in the laptop preview at %ipx',
  async (width) => {
    await page.viewport(width, 790);
    root.className = 'px-3';
    document.body.append(root);
    render(<ListeningScene playing={false} />, root);
    await document.fonts.ready;

    const laptop = root.querySelector('[aria-label="Your laptop"]');
    const title = [
      ...(laptop?.querySelectorAll<HTMLElement>('h2, p') ?? []),
    ].find(
      (node) => node.textContent?.includes('Delilah') && node.offsetWidth > 0,
    );
    expect(title?.clientWidth).toBeGreaterThan(64);
    expect(title?.offsetHeight).toBeLessThanOrEqual(20);
    expect(root.scrollWidth).toBeLessThanOrEqual(width);
  },
);
