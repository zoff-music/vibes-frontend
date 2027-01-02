import {
  Input,
  PushButton,
  SearchField,
  Select,
  textField,
} from '@vibes/ui/web';
import { render } from 'preact';
import { expect, it } from 'vitest';
import { page } from 'vitest/browser';
import '../index.css';

it('keeps compact controls when the window is narrow', async ({
  onTestFinished,
}) => {
  await page.viewport(390, 844);
  const root = document.createElement('div');
  document.body.append(root);
  onTestFinished(() => {
    render(null, root);
    root.remove();
  });
  render(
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
      <PushButton>Save</PushButton>
    </>,
    root,
  );
  const fields = root.querySelectorAll(
    'input, textarea, select, [contenteditable]',
  );
  expect(
    Array.from(fields, (field) => getComputedStyle(field).fontSize),
  ).toEqual(['14px', '13px', '13px', '14px', '14px', '12px']);
  for (const control of [
    page.getByLabelText('Admin password'),
    page.getByRole('button', { name: 'Save' }),
  ])
    expect(control.element().getBoundingClientRect().height).toBe(32);
});
