import { useAutoRejoinStore } from '@vibes/shared/room-library';
import { expect, it, vi } from 'vitest';
import { startDesktopWindow } from './desktopStart';

it('restores the last room after a successful start and respects safe starts and explicit destinations', ({
  onTestFinished,
}) => {
  const initial = location.href;
  const settings = useAutoRejoinStore.getState();
  vi.useFakeTimers();
  onTestFinished(() => {
    vi.useRealTimers();
    history.replaceState(null, '', initial);
    settings.setEnabled(settings.enabled);
    localStorage.removeItem('zoff:room-reminder');
    localStorage.removeItem('zoff-desktop-starting');
  });
  localStorage.removeItem('zoff-auto-rejoin');
  localStorage.removeItem('zoff-desktop-starting');
  localStorage.setItem('zoff:room-reminder', 'café & jazz');
  function start(path: string) {
    history.replaceState(null, '', path);
    startDesktopWindow();
    return location.pathname + location.search;
  }
  expect(start('/library')).toBe('/caf%C3%A9%20%26%20jazz');
  expect(useAutoRejoinStore.getState().enabled).toBe(true);
  expect(start('/library')).toBe('/library');
  vi.advanceTimersByTime(5000);
  expect(start('/library')).toBe('/caf%C3%A9%20%26%20jazz');
  vi.advanceTimersByTime(5000);
  expect(start('/library?safe')).toBe('/library');
  vi.advanceTimersByTime(5000);
  expect(start('/library?tab=recent')).toBe('/library?tab=recent');
  vi.advanceTimersByTime(5000);
  settings.setEnabled(false);
  expect(start('/library')).toBe('/library');
});
