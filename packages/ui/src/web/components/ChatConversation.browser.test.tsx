import type { RoomMessage } from '@vibes/models';
import { hydrate, render } from 'preact';
import { renderToString } from 'preact-render-to-string';
import { expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { ChatConversation } from './ChatConversation';

it('preserves the author control during hydration and disables a restricted chat composer', async () => {
  const root = document.createElement('div');
  document.body.append(root);
  const onName = vi.fn();
  const send = vi.fn().mockResolvedValue(true);
  const message: RoomMessage = {
    id: 'one',
    userId: 'listener',
    name: 'Listener',
    kind: 'chat',
    text: 'Hello',
    createdAt: 100,
    isAdmin: false,
  };
  const conversation = (restriction: string) => (
    <ChatConversation
      active
      messages={[message]}
      onName={onName}
      onSend={send}
      restriction={restriction}
    />
  );
  root.innerHTML = renderToString(conversation(''));
  const author = page.getByRole('button', { name: 'Listener', exact: true });
  const trigger = author.element();
  hydrate(conversation(''), root);
  expect(author.element()).toBe(trigger);
  await author.click();
  await author.click({ button: 'right' });
  expect(onName.mock.calls).toEqual([
    ['listener', 'Listener', trigger],
    ['listener', 'Listener', trigger],
  ]);
  const input = page.getByRole('textbox', { name: 'Room message' });
  for (const status of ['Timed out · 4:59', 'Banned']) {
    render(conversation(status), root);
    await expect.element(input).toBeDisabled();
    await expect.element(input).toHaveValue(status);
    await expect
      .element(page.getByRole('button', { name: 'Send message' }))
      .toBeDisabled();
  }
  render(conversation(''), root);
  await expect.element(input).toBeEnabled();
  expect(send).not.toHaveBeenCalled();
  render(null, root);
  root.remove();
});
