import { render } from 'preact';
import { act } from 'preact/test-utils';
import { expect, it } from 'vitest';
import { useRememberRoom } from './useRememberRoom';

interface RoomProps {
  minimized: boolean;
}

function Room({ minimized }: RoomProps) {
  useRememberRoom('electro', 'Electro', minimized, 'MUSIC');
  return null;
}

it('clears a retained player’s return target until the room is reopened', ({
  onTestFinished,
}) => {
  const root = document.createElement('div');
  const show = (minimized: boolean) =>
    act(() => render(<Room minimized={minimized} />, root));
  const reminder = () => localStorage.getItem('zoff:room-reminder');
  const restore = () =>
    window.dispatchEvent(
      new PageTransitionEvent('pageshow', { persisted: true }),
    );
  onTestFinished(() => render(null, root));
  show(false);
  expect(reminder()).toBe('electro');
  show(true);
  expect(reminder()).toBeNull();
  expect(document.cookie).toMatch(/electro/);
  restore();
  expect(reminder()).toBeNull();
  show(false);
  expect(reminder()).toBe('electro');
  localStorage.removeItem('zoff:room-reminder');
  restore();
  expect(reminder()).toBe('electro');
  show(true);
  expect(reminder()).toBeNull();
  show(false);
  act(() => render(null, root));
  expect(reminder()).toBeNull();
});
