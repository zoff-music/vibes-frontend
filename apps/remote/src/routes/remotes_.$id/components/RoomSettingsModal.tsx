import type { FetcherWithComponents } from '@kasperrt/smolter/preact';
import type { SourceType } from '@vibes/models';
import { classNames } from '@vibes/shared';
import { getProviderDisplayName } from '@vibes/ui/shared';
import {
  Button,
  CloseIcon,
  Input,
  Modal,
  ProviderMark,
  SegmentedToggle,
} from '@vibes/ui/web';
import type { ControllerActionData } from '../clientAction';
import type { ControllerLoaderData } from '../utils/createControllerRoomData';

interface Props {
  fetcher: FetcherWithComponents<ControllerActionData>;
  isOpen: boolean;
  onClose: () => void;
  room: NonNullable<ControllerLoaderData['room']>;
}

export function RoomSettingsModal({ fetcher, isOpen, onClose, room }: Props) {
  const updateSetting = (setting: string, value: boolean) => {
    fetcher.submit(
      {
        intent: 'updateSetting',
        roomId: room.id,
        setting,
        value: String(value),
      },
      { method: 'post' },
    );
  };

  return (
    <Modal
      ariaLabelledBy="remote-settings-title"
      isOpen={isOpen}
      onClose={onClose}
      size="sm"
    >
      <div className="flex items-center justify-between gap-4">
        <h2
          id="remote-settings-title"
          className="text-theme font-sans text-base font-semibold tracking-normal normal-case"
        >
          Room settings
        </h2>
        <Button
          type="button"
          onClick={onClose}
          variant="ghost"
          size="icon"
          aria-label="Close settings"
        >
          <CloseIcon className="h-4 w-4" />
        </Button>
      </div>

      {!room.isAdmin && room.hasPassword && (
        <fetcher.Form method="post" className="mt-5 space-y-3">
          <input type="hidden" name="intent" value="joinAdmin" />
          <input type="hidden" name="roomId" value={room.id} />
          <Input
            name="password"
            type="password"
            label="Admin password"
            required
          />
          <Button
            type="submit"
            size="field"
            className="w-full"
            variant="primary"
          >
            Authenticate
          </Button>
          {fetcher.data?.intent === 'joinAdmin' && fetcher.data.error && (
            <p
              aria-live="polite"
              className="border-error/30 bg-error/10 text-error rounded-xl border px-3 py-2 text-sm"
              role="alert"
            >
              {fetcher.data.error}
            </p>
          )}
        </fetcher.Form>
      )}

      {room.isAdmin && (
        <div className="mt-5 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            {(['server', 'host'] as const).map((mode) => (
              <fetcher.Form key={mode} method="post">
                <input type="hidden" name="intent" value="updateMode" />
                <input type="hidden" name="roomId" value={room.id} />
                <input type="hidden" name="mode" value={mode} />
                <Button
                  type="submit"
                  className="w-full capitalize"
                  variant={room.mode === mode ? 'tertiary-active' : 'tertiary'}
                >
                  {mode} mode
                </Button>
              </fetcher.Form>
            ))}
          </div>
          <SegmentedToggle
            checked={room.settings.skipAllowed}
            onChange={(value) => updateSetting('skipAllowed', value)}
            label="Allow skip"
          />
          <SegmentedToggle
            checked={room.settings.democraticSkip}
            onChange={(value) => updateSetting('democraticSkip', value)}
            label="Democratic skip"
          />
          <SegmentedToggle
            checked={room.settings.removeOnPlay}
            onChange={(value) => updateSetting('removeOnPlay', value)}
            label="Remove played"
          />
          <SegmentedToggle
            checked={room.settings.allowDuplicates}
            onChange={(value) => updateSetting('allowDuplicates', value)}
            label="Allow duplicates"
          />
          <SegmentedToggle
            checked={room.settings.onlyAdminAddPlaylistItems ?? false}
            onChange={(value) =>
              updateSetting('onlyAdminAddPlaylistItems', value)
            }
            label="Admins only add"
          />
          <SegmentedToggle
            checked={room.settings.public}
            disabled={!room.hasPassword}
            onChange={(value) => updateSetting('public', value)}
            label="Public room"
            description={
              room.hasPassword
                ? 'Show this room on the live room browser.'
                : 'Set an admin password before making a room public.'
            }
          />

          <div className="border-theme bg-theme-surface rounded-2xl border p-4">
            <p className="text-theme-muted mb-3 text-xs font-semibold tracking-wider uppercase">
              Enabled providers
            </p>
            <div
              className={classNames(
                'grid grid-cols-1 gap-2',
                (room.activeSources?.length ?? 0) > 1 && 'sm:grid-cols-2',
              )}
            >
              {room.activeSources?.map((provider) => {
                const source = provider as SourceType;
                const enabled = room.settings.enabledSources.includes(provider);
                const nextSources = enabled
                  ? room.settings.enabledSources.filter(
                      (item) => item !== provider,
                    )
                  : [...room.settings.enabledSources, provider];

                return (
                  <fetcher.Form key={provider} method="post">
                    <input type="hidden" name="intent" value="updateSources" />
                    <input type="hidden" name="roomId" value={room.id} />
                    {nextSources.map((enabledSource) => (
                      <input
                        key={enabledSource}
                        type="hidden"
                        name="enabledSources"
                        value={enabledSource}
                      />
                    ))}
                    <Button
                      type="submit"
                      size="none"
                      aria-pressed={enabled}
                      title={`${enabled ? 'Disable' : 'Enable'} ${getProviderDisplayName(source)}`}
                      className={classNames(
                        'h-12 w-full min-w-0 px-2 py-0',
                        enabled && 'border-primary/60 bg-primary/10',
                      )}
                      variant={enabled ? 'tertiary-active' : 'tertiary'}
                    >
                      <ProviderMark provider={source} />
                    </Button>
                  </fetcher.Form>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
