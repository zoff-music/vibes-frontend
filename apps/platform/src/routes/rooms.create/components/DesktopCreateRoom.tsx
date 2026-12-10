import { useNavigate, useURLLocation } from '@kasperrt/smolter/preact';
import { roomNameMaxLength, type SourceType } from '@vibes/models';
import { classNames } from '@vibes/shared';
import { AlertCircleIcon, CheckIcon, CloseIcon, DiceIcon } from '@vibes/ui/web';
import {
  FormRow,
  FormSection,
  PushButton,
  Segmented,
  Switch,
  textField,
} from '../../../components/desktop/controls';
import { DesktopGenerateRoom } from '../../../components/desktop/DesktopGenerateRoom';
import {
  toolButton,
  toolIdle,
} from '../../../components/desktop/desktopStyles';
import { RoomSuggestionList } from '../../../components/rooms/RoomSuggestionList';
import { useRoomSuggestions } from '../../../hooks/useRoomSuggestions';
import { useCreateRoom } from '../hooks/useCreateRoom';

const sourceNames: Record<SourceType, string> = {
  youtube: 'YouTube',
  soundcloud: 'SoundCloud',
};

/** New Room as a Mac form: AI first, then grouped settings and one Create button. */
export function DesktopCreateRoom() {
  const location = useURLLocation();
  const navigate = useNavigate();
  const {
    loaderData,
    createFetcher,
    roomType,
    name,
    setName,
    mode,
    setMode,
    password,
    settings,
    error,
    nameAvailability,
    nameAvailabilityError,
    reservation,
    isWaitingToCreate,
    wobblePassword,
    setWobblePassword,
    createFormRef,
    passwordRef,
    isLoading,
    isCreating,
    isGeneratingName,
    handleGenerateName,
    handleCreate,
    updateSetting,
    handlePasswordChange,
    handlePublicRoomChange,
  } = useCreateRoom();
  const suggestions = useRoomSuggestions({
    value: name,
    enabled: !isWaitingToCreate,
    onSelect: (room) => void navigate(`/${encodeURIComponent(room.id)}`),
  });
  const watch = roomType === 'WATCH';
  const items = watch ? 'videos' : 'songs';
  const providers = (loaderData.providers ?? []).filter(
    (source): source is SourceType => source in sourceNames,
  );

  const setRoomType = (type: 'MUSIC' | 'WATCH') => {
    const params = new URLSearchParams(new URL(location.href).search);
    if (type === 'WATCH') params.set('type', 'watch');
    else params.delete('type');
    const query = params.toString();
    void navigate(`/rooms/create${query ? `?${query}` : ''}`, {
      replace: true,
    });
  };

  const toggleSource = (source: SourceType, enabled: boolean) =>
    updateSetting(
      'enabledSources',
      enabled
        ? [...settings.enabledSources, source]
        : settings.enabledSources.filter((value) => value !== source),
    );

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-7 pt-6 pb-12">
      <header className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-pixel text-theme text-xl normal-case">
            New {watch ? 'Watch' : 'Music'} Room
          </h1>
          <p className="text-theme-muted text-ui mt-1">
            {watch
              ? 'Watch videos in sync with friends, from any device.'
              : 'Listen together in sync, with one shared queue.'}
          </p>
        </div>
        <Segmented
          label="Room type"
          value={watch ? 'WATCH' : 'MUSIC'}
          options={[
            ['MUSIC', 'Music'],
            ['WATCH', 'Watch'],
          ]}
          onChange={setRoomType}
        />
      </header>

      <DesktopGenerateRoom roomType={watch ? 'WATCH' : 'MUSIC'} />

      <createFetcher.Form
        ref={createFormRef}
        method="post"
        action="/rooms/create"
        onSubmit={handleCreate}
        className="flex flex-col gap-6"
      >
        <input type="hidden" name="intent" value="createRoom" />
        <input type="hidden" name="roomType" value={roomType} />
        <input
          type="hidden"
          name="reservationToken"
          value={reservation?.token ?? ''}
        />
        <input type="hidden" name="mode" value={mode} />
        <input
          type="hidden"
          name="skipAllowed"
          value={String(settings.skipAllowed)}
        />
        {settings.enabledSources.map((source) => (
          <input
            key={source}
            type="hidden"
            name="enabledSources"
            value={source}
          />
        ))}

        <FormSection
          overflow
          title="Or set it up yourself"
          footer={
            <span aria-live="polite">
              {nameAvailability === 'checking' && 'Checking the name…'}
              {nameAvailability === 'available' &&
                'That name is free. The room link uses it.'}
              {nameAvailability === 'taken' && (
                <span className="text-error">
                  That name is taken or reserved. Try another, or roll the dice.
                </span>
              )}
              {nameAvailability === 'error' && nameAvailabilityError}
              {nameAvailability === 'idle' &&
                'The name becomes the room’s link. Roll the dice for a free one.'}
            </span>
          }
        >
          <div className="flex items-center gap-3 px-3 py-2.5">
            <label
              htmlFor="create-room-name"
              className="text-theme text-ui w-32 shrink-0"
            >
              Name
            </label>
            <div
              className="relative min-w-0 flex-1"
              onFocusIn={suggestions.onFocusIn}
              onFocusOut={suggestions.onFocusOut}
            >
              <input
                id="create-room-name"
                name="name"
                maxLength={roomNameMaxLength}
                placeholder="Friday Night Vibes"
                value={name}
                autoComplete="off"
                role="combobox"
                aria-autocomplete="list"
                aria-controls={suggestions.listId}
                aria-expanded={suggestions.expanded}
                {...(suggestions.activeId && {
                  'aria-activedescendant': suggestions.activeId,
                })}
                onKeyDown={(event) => {
                  if (suggestions.onKeyDown(event)) event.preventDefault();
                }}
                onInput={(event) => setName(event.currentTarget.value)}
                className={classNames(textField, 'pr-7')}
                autoFocus={!location.search.includes('ai=1')}
              />
              <span className="pointer-events-none absolute inset-y-0 right-2 flex items-center">
                {nameAvailability === 'checking' && (
                  <span className="border-theme-muted size-3.5 animate-spin rounded-full border-2 border-t-transparent" />
                )}
                {nameAvailability === 'available' && (
                  <CheckIcon className="size-3.5 text-green-600 dark:text-green-400" />
                )}
                {nameAvailability === 'taken' && (
                  <CloseIcon className="text-error size-3.5" />
                )}
              </span>
              <RoomSuggestionList suggestions={suggestions} variant="desktop" />
            </div>
            <button
              type="button"
              onClick={handleGenerateName}
              disabled={isGeneratingName || isLoading}
              aria-label="Suggest a free room name"
              title="Suggest a free room name"
              className={classNames(toolButton, toolIdle)}
            >
              <DiceIcon
                className={classNames(
                  'size-4',
                  isGeneratingName && 'animate-dice-roll',
                )}
              />
            </button>
          </div>
          <div
            ref={passwordRef}
            className={classNames(
              'flex items-center gap-3 px-3 py-2.5 transition-colors',
              wobblePassword && 'bg-error/10',
            )}
          >
            <label
              htmlFor="create-room-password"
              className="text-theme text-ui w-32 shrink-0"
            >
              Admin password
            </label>
            <input
              id="create-room-password"
              name="password"
              type="password"
              autoComplete="new-password"
              placeholder="Optional"
              value={password}
              onInput={(event) => {
                setWobblePassword(false);
                handlePasswordChange(event);
              }}
              className={textField}
            />
          </div>
        </FormSection>

        <FormSection
          title="Playback"
          footer={
            mode === 'host'
              ? 'Host mode: your player leads, made for parties.'
              : `Server mode: Zoff keeps ${items} playing around the clock, like a radio station.`
          }
        >
          <FormRow label="Mode">
            <Segmented
              label="Room mode"
              value={mode}
              options={[
                ['server', 'Server'],
                ['host', 'Host'],
              ]}
              onChange={setMode}
            />
          </FormRow>
          <FormRow
            label="Only admins can skip"
            description={`Listeners can’t skip ${items}.`}
          >
            <Switch
              label="Only admins can skip"
              checked={!settings.skipAllowed}
              onChange={(checked) => updateSetting('skipAllowed', !checked)}
            />
          </FormRow>
          <FormRow
            label="Vote to skip"
            description="Skipping needs votes from listeners."
          >
            <Switch
              label="Vote to skip"
              name="democraticSkip"
              checked={settings.democraticSkip}
              onChange={(checked) => updateSetting('democraticSkip', checked)}
            />
          </FormRow>
          <FormRow
            label="Remove after playing"
            description={`Played ${items} leave the queue.`}
          >
            <Switch
              label="Remove after playing"
              name="removeOnPlay"
              checked={settings.removeOnPlay}
              onChange={(checked) => updateSetting('removeOnPlay', checked)}
            />
          </FormRow>
        </FormSection>

        <FormSection title="Queue">
          <FormRow
            label="Only admins can add"
            description={
              password
                ? `Listeners can vote but can’t add ${items}.`
                : 'Needs an admin password.'
            }
          >
            <Switch
              label="Only admins can add"
              name="onlyAdminAddPlaylistItems"
              checked={settings.onlyAdminAddPlaylistItems}
              onChange={(checked) => {
                if (checked && !password) {
                  setWobblePassword(true);
                  passwordRef.current?.querySelector('input')?.focus();
                  return;
                }
                updateSetting('onlyAdminAddPlaylistItems', checked);
              }}
            />
          </FormRow>
          <FormRow
            label="Allow duplicates"
            description={`The same ${watch ? 'video' : 'song'} can be queued more than once.`}
          >
            <Switch
              label="Allow duplicates"
              name="allowDuplicates"
              checked={settings.allowDuplicates}
              onChange={(checked) => updateSetting('allowDuplicates', checked)}
            />
          </FormRow>
          <FormRow
            label="Playlist import"
            description="Paste a playlist link to queue all of it."
          >
            <Switch
              label="Playlist import"
              name="playlistImport"
              checked={settings.playlistImport}
              onChange={(checked) => updateSetting('playlistImport', checked)}
            />
          </FormRow>
          {providers.map((source) => {
            const enabled = settings.enabledSources.includes(source);
            const last = enabled && settings.enabledSources.length === 1;
            return (
              <FormRow
                key={source}
                label={sourceNames[source]}
                description={
                  last
                    ? 'A room needs at least one source.'
                    : `Allow ${items} from ${sourceNames[source]}.`
                }
              >
                <Switch
                  label={`Allow ${sourceNames[source]}`}
                  disabled={last}
                  checked={enabled}
                  onChange={(checked) => toggleSource(source, checked)}
                />
              </FormRow>
            );
          })}
        </FormSection>

        <FormSection title="Visibility">
          <FormRow
            label="Public"
            description={
              password
                ? 'List the room in Discover so anyone can find it.'
                : 'Needs an admin password.'
            }
          >
            <Switch
              label="Public room"
              name="public"
              disabled={!password}
              checked={settings.public}
              onChange={handlePublicRoomChange}
            />
          </FormRow>
        </FormSection>

        {error && (
          <p role="alert" className="text-error text-ui flex items-start gap-2">
            <AlertCircleIcon className="mt-0.5 size-4 shrink-0" />
            {error}
          </p>
        )}

        <div className="border-theme flex items-center justify-end gap-2 border-t pt-4">
          <PushButton onClick={() => window.history.back()}>Cancel</PushButton>
          <PushButton
            type="submit"
            variant="primary"
            disabled={!name.trim() || isCreating}
          >
            {isCreating && (
              <span className="size-3.5 animate-spin rounded-full border-2 border-current/30 border-t-current" />
            )}
            {isWaitingToCreate && 'Checking Name…'}
            {isLoading && 'Creating…'}
            {!isCreating && 'Create Room'}
          </PushButton>
        </div>
      </createFetcher.Form>
    </main>
  );
}
