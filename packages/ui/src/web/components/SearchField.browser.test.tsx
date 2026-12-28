import '@vibes/tailwind/styles.css';
import { hydrate, render } from 'preact';
import { useState } from 'preact/compat';
import { act } from 'preact/test-utils';
import { renderToString } from 'preact-render-to-string';
import { afterEach, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { SearchField } from './SearchField';

const root = document.createElement('div');
const submit = vi.fn();
const close = vi.fn();

afterEach(() => {
  render(null, root);
  root.remove();
  vi.clearAllMocks();
});

interface LibraryProps {
  compact: boolean;
}

function Library({ compact }: LibraryProps) {
  const [value, setValue] = useState('');
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit(new FormData(event.currentTarget).get('q'));
      }}
    >
      <SearchField
        compact={compact}
        name="q"
        label="Search public rooms"
        submitIcon={compact}
        value={value}
        onInput={setValue}
        onClear={() => setValue('')}
      />
    </form>
  );
}

it.each([false, true])(
  'hydrates, submits and keeps focus after clearing with compact=%s',
  async (compact) => {
    document.body.append(root);
    root.innerHTML = renderToString(<Library compact={compact} />);
    const search = page.getByRole('searchbox', { name: 'Search public rooms' });
    const original = search.element();
    await act(() => hydrate(<Library compact={compact} />, root));
    expect(search.element()).toBe(original);
    await search.fill('lofi');
    await userEvent.keyboard('{Enter}');
    expect(submit).toHaveBeenCalledExactlyOnceWith('lofi');
    await page.getByRole('button', { name: 'Clear search' }).click();
    await expect.element(search).toHaveFocus();
    await expect.element(search).toHaveValue('');
    await search.fill('music');
    await userEvent.keyboard('{Escape}');
    await expect.element(search).toHaveValue('');
    expect(submit).toHaveBeenCalledTimes(1);
  },
);

function Queue() {
  const [query, setQuery] = useState('Jazz');
  return (
    <SearchField
      label="Find song in queue"
      value={query}
      onInput={setQuery}
      onClear={() => setQuery('')}
      clearLabel="Clear queue search"
      close={{ label: 'Close queue search', onClick: close }}
    />
  );
}

it('leaves composition alone and gives queue search separate clear and close actions', async () => {
  document.body.append(root);
  render(<Queue />, root);
  const search = page.getByRole('searchbox');
  search.element().dispatchEvent(
    new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      isComposing: true,
    }),
  );
  expect(close).not.toHaveBeenCalled();
  await page.getByRole('button', { name: 'Clear queue search' }).click();
  await expect.element(search).toHaveFocus();
  await expect.element(search).toHaveValue('');
  await page.getByRole('button', { name: 'Close queue search' }).click();
  expect(close).toHaveBeenCalledOnce();
});
