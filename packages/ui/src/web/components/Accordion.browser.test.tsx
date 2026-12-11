import '@vibes/tailwind/styles.css';
import { hydrate, render } from 'preact';
import renderToString from 'preact-render-to-string';
import { afterEach, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { Accordion } from './Accordion';

const root = document.createElement('div');

afterEach(() => {
  render(null, root);
  root.remove();
});

it.each(['card', 'settings'] as const)(
  'opens the %s disclosure before hydration and respects the motion preference in both directions',
  async (variant) => {
    const view = (
      <Accordion title="Question" variant={variant}>
        Answer
      </Accordion>
    );
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    root.innerHTML = renderToString(view);
    document.body.append(root);
    const details = root.querySelector('details');
    const summary = root.querySelector('summary');
    const panel = summary?.nextElementSibling;
    if (!details || !summary || !panel) throw new Error('Missing disclosure');

    const closedHeight = details.offsetHeight;
    summary.click();
    await expect.poll(() => getComputedStyle(panel).opacity).toBe('1');
    const openHeight = details.offsetHeight;
    expect(openHeight).toBeGreaterThan(closedHeight);
    hydrate(view, root);
    expect(details.open).toBe(true);

    for (const targetHeight of [closedHeight, openHeight]) {
      summary.click();
      if (reduced) {
        expect(getComputedStyle(panel).transitionProperty).toBe('none');
        expect(details.offsetHeight).toBe(targetHeight);
        continue;
      }
      await expect
        .poll(
          () => {
            const height = details.offsetHeight;
            return height > closedHeight && height < openHeight;
          },
          { interval: 10 },
        )
        .toBe(true);
      await expect.poll(() => details.offsetHeight).toBe(targetHeight);
    }
  },
);

it('clips the open header to the rounded card corners', () => {
  render(
    <Accordion title="Question" open>
      Answer
    </Accordion>,
    root,
  );
  root.className = 'm-8';
  document.body.append(root);
  const details = root.querySelector('details');
  const summary = root.querySelector('summary');
  if (!details || !summary) throw new Error('Missing disclosure');
  const { top, left, width } = details.getBoundingClientRect();
  expect(
    summary.contains(document.elementFromPoint(left + width / 2, top + 4)),
  ).toBe(true);
  expect(summary.contains(document.elementFromPoint(left + 2, top + 2))).toBe(
    false,
  );
});

it('keeps focus on the settings header when an opening is reversed with the keyboard', async () => {
  render(
    <Accordion title="What’s New" variant="settings">
      <button type="button">React</button>
    </Accordion>,
    root,
  );
  document.body.append(root);
  const details = root.querySelector('details');
  const summary = root.querySelector('summary');
  const reaction = root.querySelector('button');
  if (!details || !summary || !reaction)
    throw new Error('Missing release controls');
  summary.focus();
  await userEvent.keyboard('{Enter}');
  expect(details.open).toBe(true);
  await userEvent.keyboard(' ');
  expect(details.open).toBe(false);
  await expect.poll(() => getComputedStyle(reaction).visibility).toBe('hidden');
  reaction.focus();
  expect(document.activeElement).toBe(summary);
});
