import { hydrate, render } from 'preact';
import { act } from 'preact/test-utils';
import { renderToString } from 'preact-render-to-string';
import { expect, it } from 'vitest';
import { Experiment } from './Experiment';

it.each(['control', 'shortcut'])(
  'hydrates %s without a second button, layout shift or replacement',
  async (variant) => {
    const root = document.createElement('div');
    document.body.append(root);
    const form = () => (
      <form>
        <input aria-label="Room name" />
        <Experiment variant={variant} when="shortcut">
          <button type="submit">Start room</button>
        </Experiment>
        <section>Room settings</section>
        <Experiment variant={variant} when="control">
          <button type="submit">Start room</button>
        </Experiment>
      </form>
    );
    root.innerHTML = renderToString(form());
    const button = root.querySelector('button');
    const before = button?.getBoundingClientRect().toJSON();
    expect(root.querySelectorAll('button')).toHaveLength(1);
    const changes: MutationRecord[] = [];
    const observer = new MutationObserver((records) =>
      changes.push(...records),
    );
    observer.observe(root, { childList: true, subtree: true });
    await act(() => hydrate(form(), root));
    expect(root.querySelector('button')).toBe(button);
    expect(button?.getBoundingClientRect().toJSON()).toEqual(before);
    expect(changes).toHaveLength(0);
    expect(root.querySelectorAll('form > *')).toHaveLength(3);
    observer.disconnect();
    render(null, root);
    root.remove();
  },
);
