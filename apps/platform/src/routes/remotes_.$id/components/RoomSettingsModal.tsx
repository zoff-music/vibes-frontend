import type { FetcherWithComponents } from '@kasperrt/smolter/preact';
import type { RoomV2 } from '@vibes/models';
import {
  roomSettingsSearchItems,
  type SettingsSearchItem,
} from '@vibes/ui/shared';
import {
  FormSection,
  PushButton,
  RoomPreferences,
  textField,
} from '@vibes/ui/web';
import { WebSettings } from '../../../components/settings/WebSettings';
import type { ControllerActionData } from '../clientAction';

interface RoomSettingsModalProps {
  fetcher: FetcherWithComponents<ControllerActionData>;
  onClose: () => void;
  room: RoomV2;
}

export function RoomSettingsModal({
  fetcher,
  onClose,
  room,
}: RoomSettingsModalProps) {
  const busy = fetcher.state !== 'idle';
  const providers = (room.activeSources ?? []).filter(
    (source) => room.roomType === 'MUSIC' || source === 'youtube',
  );
  const searchItems: SettingsSearchItem[] = [];
  for (const item of roomSettingsSearchItems) {
    if (item.id === 'setting-room-admin') {
      if (!room.isAdmin && room.hasPassword) {
        searchItems.push({
          ...item,
          description: 'Log in to manage this room',
          keywords: ['password', 'login', 'auth', 'unlock'],
        });
      }
      continue;
    }
    if (!room.isAdmin || item.id === 'setting-room-playlist-import') continue;
    if (item.id === 'setting-room-sources') {
      if (providers.length) {
        searchItems.push({
          ...item,
          description: 'Choose which sources to allow in this room',
          keywords: ['providers', ...providers],
        });
      }
      continue;
    }
    searchItems.push(item);
  }

  return (
    <WebSettings
      tab="room"
      room={room}
      onClose={onClose}
      roomSearchItems={searchItems}
    >
      {!room.isAdmin && room.hasPassword && (
        <FormSection
          id="setting-room-admin"
          title="Unlock room settings"
          description="Enter the room’s admin password to change settings and manage the queue."
        >
          <fetcher.Form method="post" className="flex flex-col gap-2 px-3 py-3">
            <input type="hidden" name="intent" value="joinAdmin" />
            <input type="hidden" name="roomId" value={room.id} />
            <div className="flex items-center gap-2">
              <input
                aria-label="Admin password"
                autoComplete="current-password"
                enterKeyHint="go"
                aria-invalid={
                  fetcher.data?.intent === 'joinAdmin' &&
                  Boolean(fetcher.data.error)
                }
                className={textField}
                name="password"
                placeholder="Admin password"
                type="password"
                required
              />
              <PushButton type="submit" variant="primary" disabled={busy}>
                {busy ? 'Checking…' : 'Log In'}
              </PushButton>
            </div>
            {fetcher.data?.intent === 'joinAdmin' && fetcher.data.error && (
              <p className="text-error text-xs" role="alert">
                {fetcher.data.error}
              </p>
            )}
          </fetcher.Form>
        </FormSection>
      )}
      {!room.isAdmin && !room.hasPassword && (
        <p className="text-theme-muted text-ui">
          Set an admin password in the room before managing it from Remote.
        </p>
      )}
      {room.isAdmin && (
        <RoomPreferences
          room={room}
          providers={providers}
          isAdmin
          locked={busy}
          onModeChange={(mode) =>
            void fetcher.submit(
              { intent: 'updateMode', roomId: room.id, mode },
              { method: 'post' },
            )
          }
          onSettingChange={(setting, value) =>
            void fetcher.submit(
              {
                intent: 'updateSetting',
                roomId: room.id,
                setting,
                value: String(value),
              },
              { method: 'post' },
            )
          }
          onSourcesChange={(sources) => {
            const data = new FormData();
            data.set('intent', 'updateSources');
            data.set('roomId', room.id);
            for (const source of sources) data.append('enabledSources', source);
            void fetcher.submit(data, { method: 'post' });
          }}
        />
      )}
    </WebSettings>
  );
}
