import {
  Input,
  PushButton,
  SearchField,
  Select,
  textField,
} from '@vibes/ui/web';
import { hydrate, render } from 'preact';
import { act } from 'preact/test-utils';
import { renderToString } from 'preact-render-to-string';
import { afterEach, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import platformStyles from '../index.css?url';
import remoteStyles from './remote.css?url';

const root = document.createElement('div');
const stylesheet = document.createElement('link');
stylesheet.rel = 'stylesheet';

afterEach(() => {
  render(null, root);
  root.remove();
  stylesheet.remove();
  delete document.documentElement.dataset.shell;
  document.documentElement.style.removeProperty('font-size');
});

it.each([
  ['Platform', platformStyles],
  ['Remote', remoteStyles],
])(
  'keeps %s fields at a readable size before iOS focuses them',
  async (_, href) => {
    await page.viewport(390, 844);
    stylesheet.href = href;
    document.head.append(stylesheet);
    await expect.poll(() => stylesheet.sheet).not.toBeNull();
    document.body.append(root);
    const form = (
      <>
        <Input label="Room name" />
        <input
          type="password"
          aria-label="Admin password"
          className={textField}
        />
        <SearchField
          compact
          label="Queue search"
          value="Music"
          onInput={() => {}}
          onClear={() => {}}
        />
        <textarea aria-label="Description" className="text-sm" />
        <Select aria-label="Source">
          <option>YouTube</option>
        </Select>
        <div contentEditable="plaintext-only" className="text-xs">
          Notes
        </div>
        <input type="range" aria-label="Volume" className="text-xs" />
        <PushButton>Save</PushButton>
      </>
    );
    root.innerHTML = renderToString(form);

    const fields = root.querySelectorAll<HTMLElement>(
      'input:not([type="range"]), textarea, select, [contenteditable]',
    );
    const sizes = () =>
      Array.from(fields, (field) => getComputedStyle(field).fontSize);
    expect(sizes()).toEqual(Array(6).fill('16px'));
    await act(() => hydrate(form, root));
    for (const field of fields) {
      expect(field.isConnected).toBe(true);
      expect(getComputedStyle(field).fontSize).toBe('16px');
      field.focus();
      expect(getComputedStyle(field).fontSize).toBe('16px');
    }
    const password = page.getByLabelText('Admin password').element();
    const save = page.getByRole('button', { name: 'Save' }).element();
    const clear = page.getByRole('button', { name: 'Clear search' }).element();
    for (const control of [password, save, clear]) {
      expect(control.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
    }
    expect(getComputedStyle(page.getByRole('slider').element()).fontSize).toBe(
      '12px',
    );
    expect(
      getComputedStyle(page.getByText('Room name').element()).fontSize,
    ).toBe('14px');

    document.documentElement.style.fontSize = '20px';
    expect(sizes()).toEqual(Array(6).fill('20px'));
    document.documentElement.style.removeProperty('font-size');
    const compact = ['14px', '13px', '13px', '14px', '14px', '12px'];
    document.documentElement.dataset.shell = 'desktop';
    expect(sizes()).toEqual(compact);
    for (const control of [password, save]) {
      expect(control.getBoundingClientRect().height).toBe(32);
    }
    delete document.documentElement.dataset.shell;
    await page.viewport(1280, 800);
    expect(sizes()).toEqual(compact);
  },
);
