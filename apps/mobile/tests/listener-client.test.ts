import { type ApiV3Client, subscribeRoomEventsV3 } from '@vibes/api';
import { expect, test, vi } from 'vitest';
import appConfig from '../app.json';

const requests = vi.fn<(request: Request) => Promise<Response>>();
vi.mock('expo/fetch', () => ({ fetch: requests }));
vi.mock('react-native', () => ({ Platform: { OS: 'android', Version: 36 } }));

test('identifies the Android mobile app on the room event stream', async () => {
  const { mobileApiV3 } = await vi.importActual<{ mobileApiV3: ApiV3Client }>(
    '../src/lib/api',
  );
  requests.mockResolvedValueOnce(new Response(null, { status: 401 }));

  await subscribeRoomEventsV3(mobileApiV3, 'lounge', vi.fn());

  const [request] = requests.mock.calls[0];
  expect(request.headers.get('user-agent')).toBe(
    `ZoffMobile/${appConfig.expo.version} (android 36)`,
  );
});
