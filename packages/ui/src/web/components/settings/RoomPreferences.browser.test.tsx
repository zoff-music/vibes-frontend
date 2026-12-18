import '@vibes/tailwind/styles.css';
import type { RoomV2 } from '@vibes/models';
import { render } from 'preact';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { RoomPreferences } from './RoomPreferences';

const room: RoomV2 = {
  id: 'studio',
  name: 'Studio',
  mode: 'server',
  roomType: 'MUSIC',
  hasPassword: true,
  createdAt: '2026-01-01T00:00:00Z',
  isGenerating: false,
  generationCount: 0,
  roomGenerationMaxDailyCount: 1,
  roomGenerationMaxExistingPlaylistItems: 10,
  settings: {
    skipAllowed: true,
    democraticSkip: true,
    skipVoteThreshold: 1,
    maxContinuousAdds: 1,
    removeOnPlay: false,
    allowDuplicates: false,
    enabledSources: ['youtube', 'soundcloud'],
    public: false,
    playlistImport: false,
  },
};

let root: HTMLDivElement;
const onModeChange = vi.fn();
const onSettingChange = vi.fn();
const onSourcesChange = vi.fn();

beforeEach(() => {
  root = document.createElement('div');
  document.body.append(root);
  vi.clearAllMocks();
});

afterEach(() => {
  render(null, root);
  root.remove();
});

function showRoom(current: RoomV2, locked = false) {
  render(
    <RoomPreferences
      room={current}
      providers={['youtube', 'soundcloud']}
      isAdmin
      locked={locked}
      onModeChange={onModeChange}
      onSettingChange={onSettingChange}
      onSourcesChange={onSourcesChange}
    />,
    root,
  );
}

it('maps Remote controls to the room settings and omits unsupported playlist imports', async () => {
  await page.viewport(320, 740);
  showRoom(room);
  expect(root.scrollWidth).toBe(root.clientWidth);
  expect(
    page.getByRole('switch', { name: 'Playlist import' }).elements(),
  ).toHaveLength(0);
  await page.getByRole('switch', { name: 'Only admins can skip' }).click();
  expect(onSettingChange).toHaveBeenCalledWith('skipAllowed', false);
  await page.getByRole('switch', { name: 'Allow SoundCloud' }).click();
  expect(onSourcesChange).toHaveBeenCalledWith(['youtube']);
  await page.getByRole('button', { name: 'Host' }).click();
  expect(onModeChange).toHaveBeenCalledWith('host');
  showRoom(room, true);
  for (const button of root.querySelectorAll('button'))
    expect(button.disabled).toBe(true);
});

it('protects the last Watch source, host skip policy and room visibility', async () => {
  showRoom({ ...room, roomType: 'WATCH', mode: 'host', flagged: true });
  expect(
    page.getByRole('switch', { name: 'Allow SoundCloud' }).elements(),
  ).toHaveLength(0);
  for (const name of ['Allow YouTube', 'Vote to skip', 'Public room']) {
    await expect.element(page.getByRole('switch', { name })).toBeDisabled();
  }
  showRoom({ ...room, hasPassword: false });
  await expect
    .element(page.getByRole('switch', { name: 'Public room' }))
    .toBeDisabled();
  await expect
    .element(page.getByRole('switch', { name: 'Only admins can add' }))
    .toBeDisabled();
});
