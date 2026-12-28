import './tizen.css';
import { type PublicRoomV3, roomNameMaxLength } from '@vibes/models';
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import type { TvRoomTypeFilter } from '../utils/recent-rooms';
import { TizenLanding } from './tizen-landing';
import { useSpatialNavigation } from './use-spatial-navigation';

const { load, rooms } = vi.hoisted(() => ({
  load: vi.fn(),
  rooms: [] as PublicRoomV3[],
}));
vi.mock('@/lib/api', () => ({
  tvApi: { v2: { get: vi.fn() } },
  tvApiV3: { get: load },
}));

const root = document.createElement('div');
const join = vi.fn();
const changeType = vi.fn();

interface LandingProps {
  roomType: TvRoomTypeFilter;
}

function Landing({ roomType }: LandingProps) {
  useSpatialNavigation();
  return (
    <TizenLanding
      roomType={roomType}
      loading={false}
      error=""
      isAIMode={false}
      recentRooms={[]}
      onJoinOrCreateRoom={join}
      onJoinRoom={join}
      onChangeRoomType={changeType}
      onGenerateRoom={() => {}}
      onToggleAIMode={() => {}}
    />
  );
}

beforeEach(async () => {
  vi.clearAllMocks();
  load.mockResolvedValue([null, { rooms, from: 0, total: 24 }]);
  await page.viewport(1280, 720);
  document.body.append(root);
  await act(() => render(<Landing roomType="ALL" />, root));
});

afterEach(() => {
  render(null, root);
  root.remove();
  rooms.length = 0;
});

it('keeps selection visible when focus moves and lets the remote edit a room name', async () => {
  const discover = page.getByRole('button', { name: 'Discover' });
  await expect.element(discover).toHaveFocus();
  const yellow = 'rgb(255, 243, 106)';
  expect(getComputedStyle(discover.element()).borderColor).toBe(yellow);
  await userEvent.keyboard('{ArrowRight}');
  await expect
    .element(page.getByRole('button', { name: 'Recent' }))
    .toHaveFocus();
  expect(getComputedStyle(discover.element()).borderColor).toBe(
    'rgb(0, 217, 255)',
  );
  await page.getByRole('button', { name: /Join or create/ }).click();
  const name = page.getByRole('textbox', { name: 'Room name' });
  await expect
    .element(name)
    .toHaveAttribute('maxlength', String(roomNameMaxLength));
  const button = page
    .getByRole('form', { name: 'Room entry' })
    .getByRole('button', { name: 'Join or create' });
  await expect.element(button).toBeDisabled();
  await name.fill('jazz');
  await expect.element(button).toBeEnabled();
  expect(getComputedStyle(name.element()).borderColor).toBe(yellow);
  expect(name.element().getBoundingClientRect().height).toBe(
    button.element().getBoundingClientRect().height,
  );
  await userEvent.keyboard('{ArrowLeft}X');
  await expect.element(name).toHaveValue('jazXz');
  await userEvent.keyboard('{Enter}');
  expect(join).toHaveBeenCalledExactlyOnceWith('jazXz');
});

it('moves Down into suggestions without focusing controls hidden behind them', async () => {
  rooms.push({
    id: 'lounge',
    name: 'Lounge',
    roomType: 'MUSIC',
    playlistItemCount: 3,
    listenerCount: 2,
  });
  await page.getByRole('button', { name: 'Join or create' }).click();
  const name = page.getByRole('textbox', { name: 'Room name' });
  await name.fill('lou');
  const suggestion = page.getByRole('button', { name: 'Join Lounge' });
  await expect.element(suggestion).toBeVisible();
  await userEvent.keyboard('{ArrowDown}');
  await expect.element(suggestion).toHaveFocus();
  await userEvent.keyboard('{ArrowDown}');
  await expect.element(suggestion).toHaveFocus();
  await userEvent.keyboard('{Enter}');
  expect(join).toHaveBeenCalledExactlyOnceWith('lounge');
});

it('pages and filters the submitted search without submitting a draft or refreshing other tabs', async () => {
  await page.getByRole('button', { name: 'Browse' }).click();
  const field = page.getByRole('textbox', { name: 'Search public rooms' });
  await field.fill(' jazz ');
  await userEvent.keyboard('{Enter}');
  expect(load).toHaveBeenLastCalledWith(
    '/rooms/public',
    {
      $search: { from: 0, to: 11, q: 'jazz', live: false },
    },
    { signal: expect.any(AbortSignal), retry: 0 },
  );
  load.mockClear();
  await field.fill('rock');
  expect(load).not.toHaveBeenCalled();
  await page.getByRole('button', { name: 'Next' }).click();
  expect(load).toHaveBeenCalledExactlyOnceWith(
    '/rooms/public',
    { $search: { from: 12, to: 23, q: 'jazz', live: false } },
    { signal: expect.any(AbortSignal), retry: 0 },
  );
  await page.getByRole('button', { name: 'Watch', exact: true }).click();
  expect(changeType).toHaveBeenCalledExactlyOnceWith('WATCH');
  await act(() => render(<Landing roomType="WATCH" />, root));
  expect(load).toHaveBeenLastCalledWith(
    '/rooms/public',
    { $search: { from: 0, to: 11, q: 'jazz', live: false, roomType: 'WATCH' } },
    { signal: expect.any(AbortSignal), retry: 0 },
  );
  await expect.element(field).toHaveValue('rock');
  await page.getByRole('button', { name: 'Recent' }).click();
  await act(() => render(<Landing roomType="MUSIC" />, root));
  expect(load).toHaveBeenCalledTimes(2);
});
