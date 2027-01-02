import { Link, useNavigate, useSearchParams } from '@kasperrt/smolter/preact';
import { roomNameMaxLength, type SourceType } from '@vibes/models';
import { classNames } from '@vibes/shared';
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  Button,
  CheckIcon,
  CloseIcon,
  DiceIcon,
  Experiment,
  fieldControlClassName,
  ProviderMark,
  SegmentedToggle,
} from '@vibes/ui/web';
import { useState } from 'preact/compat';
import { SitePage } from '../../../components/layout/SitePage';
import { TextLink } from '../../../components/layout/TextLink';
import { RoomSuggestionList } from '../../../components/rooms/RoomSuggestionList';
import { useRoomSuggestions } from '../../../hooks/useRoomSuggestions';
import { useCreateRoom } from '../hooks/useCreateRoom';

interface ProviderOption {
  id: SourceType;
  label: string;
}

const roomTypeOptions = [
  ['MUSIC', 'Music'],
  ['WATCH', 'Watch'],
] as const;

const providerOptions: ProviderOption[] = [
  { id: 'youtube', label: 'YouTube' },
  { id: 'soundcloud', label: 'SoundCloud' },
];

export function CreateRoom() {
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
    handleSourceToggle,
    handlePasswordChange,
    handlePublicRoomChange,
    publicRoomDescription,
  } = useCreateRoom();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const suggestions = useRoomSuggestions({
    value: name,
    enabled: !isWaitingToCreate,
    onSelect: (room) => void navigate(`/${encodeURIComponent(room.id)}`),
  });

  const availableProviders = providerOptions.filter(({ id }) =>
    loaderData.providers?.includes(id),
  );

  // Never move a mounted form's submit button during a provider refresh
  // or a switch between Music and Watch.
  const [assignment] = useState(loaderData.startVariant ?? '');
  const variant = assignment || 'control';
  const startRoom = (
    <>
      {error && (
        <div className="border-error/40 bg-error/10 text-error rounded-2xl border p-4 text-sm">
          <div className="flex items-start gap-3">
            <AlertCircleIcon className="text-error mt-0.5 h-5 w-5 shrink-0" />
            <p className="flex-1">{error}</p>
          </div>
        </div>
      )}

      <Button
        type="submit"
        data-measure="submit"
        disabled={!name.trim() || isCreating}
        variant="primary"
        size="large"
        className="h-12 w-full gap-2.5"
      >
        {isWaitingToCreate && (
          <>
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
            <span>Checking name…</span>
          </>
        )}
        {isLoading && (
          <>
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
            <span>Creating room…</span>
          </>
        )}
        {!isCreating && (
          <>
            <span>Start room</span>
            <ArrowRightIcon className="h-4 w-4" />
          </>
        )}
      </Button>
    </>
  );

  return (
    <SitePage>
      <createFetcher.Form
        ref={createFormRef}
        data-start-variant={assignment}
        method="post"
        action="/rooms/create"
        onSubmit={handleCreate}
        className="relative z-10 flex w-full flex-col pt-6 pb-12 sm:pt-8 sm:pb-16"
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
          name="skipAllowed"
          type="hidden"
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

        <div className="mb-6 flex items-center">
          <Link
            to="/"
            className="group text-theme-muted hover:text-theme inline-flex cursor-pointer items-center gap-1.5 rounded-lg py-1 pr-2 text-sm font-medium transition-colors"
          >
            <ArrowLeftIcon className="size-4 transition-transform duration-150 group-hover:-translate-x-0.5" />
            <span>Back</span>
          </Link>
        </div>

        <header className="mb-8">
          <h1
            id="create-heading"
            className="font-pixel text-theme text-3xl leading-tight tracking-tight normal-case sm:text-4xl"
          >
            {roomType === 'WATCH'
              ? 'Create a watch room'
              : 'Create a music room'}
          </h1>
          <p className="text-theme-muted mt-2.5 max-w-2xl text-sm leading-relaxed sm:text-base">
            {roomType === 'WATCH'
              ? 'Share one link to watch YouTube in sync. Choose a host to pause and seek for everyone, or let the video queue play automatically.'
              : 'Name your room, choose your music sources and share the link. Friends can add songs and vote from a browser or the Zoff app.'}
          </p>
        </header>

        <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
          <div className="space-y-5">
            {/* 1. ROOM TYPE */}
            <section className="border-theme bg-theme-surface rounded-2xl border p-5 sm:p-6">
              <p
                id="create-room-type"
                className="text-theme-muted mb-3 block text-xs font-semibold tracking-wider uppercase"
              >
                Room type
              </p>
              <nav
                aria-labelledby="create-room-type"
                className="border-theme bg-theme grid grid-cols-2 gap-1 rounded-xl border p-1"
              >
                {roomTypeOptions.map(([type, label]) => {
                  const active = roomType === type;
                  const next = new URLSearchParams(searchParams);
                  if (type === 'WATCH') next.set('type', 'watch');
                  else next.delete('type');
                  const query = next.toString();

                  return (
                    <Link
                      key={type}
                      to={`/rooms/create${query ? `?${query}` : ''}`}
                      replace
                      preventScrollReset
                      aria-current={active ? 'page' : false}
                      className={classNames(
                        'focus-visible:ring-secondary flex h-10 items-center justify-center rounded-lg border text-sm font-medium transition-all duration-150 focus-visible:ring-2 focus-visible:outline-none',
                        active &&
                          'border-theme-strong bg-theme-elevated text-theme shadow-xs',
                        !active &&
                          'text-theme-muted hover:text-theme border-transparent',
                      )}
                    >
                      {label}
                    </Link>
                  );
                })}
              </nav>
              <p className="text-theme-subtle mt-2.5 text-xs leading-relaxed">
                {roomType === 'WATCH'
                  ? 'Choose YouTube videos that allow embedded playback. Availability can vary by country.'
                  : 'Queue songs from YouTube and SoundCloud and listen together.'}
              </p>
            </section>

            {/* 2. ROOM NAME */}
            <section className="border-theme bg-theme-surface rounded-2xl border p-5 sm:p-6">
              <label
                htmlFor="create-room-name"
                className="text-theme-muted mb-2.5 block text-xs font-semibold tracking-wider uppercase"
              >
                Room name
              </label>
              <div
                className="relative"
                onFocusIn={suggestions.onFocusIn}
                onFocusOut={suggestions.onFocusOut}
              >
                <input
                  id="create-room-name"
                  data-measure="name"
                  name="name"
                  maxLength={roomNameMaxLength}
                  type="text"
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
                  onChange={(e) => setName(e.currentTarget.value)}
                  className={classNames(
                    fieldControlClassName({
                      variant: 'inset',
                      trailingAction: true,
                    }),
                    'w-full',
                  )}
                  autoFocus
                />

                {nameAvailability === 'checking' && (
                  <span className="border-theme-muted absolute top-1/2 right-12 h-4 w-4 -translate-y-1/2 animate-spin rounded-full border-2 border-t-transparent" />
                )}
                {nameAvailability === 'available' && (
                  <CheckIcon className="absolute top-1/2 right-12 h-4 w-4 -translate-y-1/2 text-green-500" />
                )}
                {nameAvailability === 'taken' && (
                  <CloseIcon className="text-error absolute top-1/2 right-12 h-4 w-4 -translate-y-1/2" />
                )}
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  onClick={handleGenerateName}
                  disabled={isGeneratingName || isLoading}
                  data-measure="dice"
                  aria-label="Generate a memorable room name"
                  title="Generate a memorable room name"
                  className="text-theme-muted hover:text-theme absolute top-1/2 right-1 -translate-y-1/2"
                >
                  {isGeneratingName && (
                    <DiceIcon className="animate-dice-roll h-4 w-4" />
                  )}
                  {!isGeneratingName && <DiceIcon className="h-4 w-4" />}
                </Button>
                <RoomSuggestionList suggestions={suggestions} variant="web" />
              </div>
              <p className="text-theme-subtle mt-2 text-xs">
                Use the dice for an available name that is easy to share.
              </p>
              <div className="mt-1.5 min-h-4 text-xs" aria-live="polite">
                {nameAvailability === 'checking' && (
                  <span className="text-theme-subtle">
                    Checking availability…
                  </span>
                )}
                {nameAvailability === 'available' && (
                  <span className="text-emerald-600 dark:text-emerald-400">
                    This name is available.
                  </span>
                )}
                {nameAvailability === 'taken' && (
                  <span className="text-error">
                    This name is already in use or temporarily reserved.
                  </span>
                )}
                {nameAvailability === 'error' && nameAvailabilityError && (
                  <span className="text-theme-muted">
                    {nameAvailabilityError}
                  </span>
                )}
              </div>
            </section>

            <Experiment variant={variant} when="shortcut">
              {startRoom}
            </Experiment>

            {/* 3. ADMIN PASSWORD */}
            <section
              ref={passwordRef}
              data-measure="password"
              className={classNames(
                'rounded-2xl border border-theme bg-theme-surface p-5 transition-all duration-200 sm:p-6',
                wobblePassword && 'border-red-500 ring-2 ring-red-500/40',
              )}
            >
              <label
                htmlFor="create-room-password"
                className={classNames(
                  'mb-2.5 block text-xs font-semibold uppercase tracking-wider transition-colors',
                  wobblePassword ? 'text-red-500' : 'text-theme-muted',
                )}
              >
                Admin password
                <span className="text-theme-subtle ml-1.5 font-normal tracking-normal normal-case">
                  (optional)
                </span>
              </label>
              <input
                id="create-room-password"
                name="password"
                autoComplete="new-password"
                type="password"
                placeholder="For room control"
                value={password}
                onChange={handlePasswordChange}
                aria-invalid={wobblePassword}
                className={classNames(
                  fieldControlClassName({ variant: 'inset' }),
                  'w-full',
                )}
              />
              <p
                className={classNames(
                  'mt-2 text-xs transition-colors',
                  wobblePassword
                    ? 'font-medium text-red-400'
                    : 'text-theme-subtle',
                )}
              >
                {wobblePassword
                  ? 'Password required for “Admins only add”.'
                  : 'Leave empty to let anyone control playback.'}
              </p>
            </section>

            {/* 4. ALLOWED SOURCES */}
            <section className="border-theme bg-theme-surface rounded-2xl border p-5 sm:p-6">
              <p
                id="create-room-sources"
                className="text-theme-muted mb-3 block text-xs font-semibold tracking-wider uppercase"
              >
                Allowed sources
              </p>
              <fieldset
                aria-labelledby="create-room-sources"
                className={classNames(
                  'm-0 grid min-w-0 grid-cols-1 gap-2.5 border-0 p-0',
                  availableProviders.length > 1 && 'sm:grid-cols-2',
                )}
              >
                {availableProviders.map(({ id, label }) => {
                  const isEnabled = settings.enabledSources.includes(id);

                  return (
                    <Button
                      key={id}
                      value={id}
                      size="none"
                      onClick={handleSourceToggle}
                      variant={isEnabled ? 'tertiary-active' : 'tertiary'}
                      aria-pressed={isEnabled}
                      className={classNames(
                        'h-12 w-full min-w-0 rounded-xl px-3 py-0 disabled:opacity-100',
                        isEnabled && 'border-primary/60 bg-primary/10',
                      )}
                      title={`${isEnabled ? 'Disable' : 'Enable'} ${label}`}
                    >
                      <ProviderMark provider={id} />
                    </Button>
                  );
                })}
              </fieldset>
            </section>

            {/* 5. ROOM MODE */}
            <section className="border-theme bg-theme-surface rounded-2xl border p-5 sm:p-6">
              <p
                id="create-room-mode"
                className="text-theme-muted mb-3 block text-xs font-semibold tracking-wider uppercase"
              >
                Room mode
              </p>
              <fieldset
                aria-labelledby="create-room-mode"
                className="border-theme bg-theme m-0 grid min-w-0 grid-cols-2 gap-1 rounded-xl border p-1"
              >
                <button
                  type="button"
                  onClick={() => setMode('server')}
                  aria-pressed={mode === 'server'}
                  className={classNames(
                    'cursor-pointer rounded-lg border px-3 py-2 text-center text-xs font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary',
                    mode === 'server'
                      ? 'border-theme-strong bg-theme-elevated text-theme shadow-xs'
                      : 'border-transparent text-theme-muted hover:text-theme',
                  )}
                >
                  Server mode
                </button>
                <button
                  type="button"
                  onClick={() => setMode('host')}
                  aria-pressed={mode === 'host'}
                  className={classNames(
                    'cursor-pointer rounded-lg border px-3 py-2 text-center text-xs font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary',
                    mode === 'host'
                      ? 'border-theme-strong bg-theme-elevated text-theme shadow-xs'
                      : 'border-transparent text-theme-muted hover:text-theme',
                  )}
                >
                  Host mode
                </button>
              </fieldset>
              <p className="text-theme-subtle mt-2.5 text-xs leading-relaxed">
                {mode === 'server'
                  ? roomType === 'WATCH'
                    ? 'Server mode keeps videos playing in sync automatically for everyone.'
                    : 'Server mode auto-plays music 24/7 like a shared radio room.'
                  : 'Host mode lets the room host control play, pause, and skips for everyone.'}{' '}
                <TextLink to="/discovery/rooms#room-modes">
                  Compare playback modes
                </TextLink>
              </p>
            </section>
          </div>

          <div className="space-y-5">
            <section
              data-measure="settings"
              className="border-theme bg-theme-surface rounded-2xl border p-5 sm:p-6"
            >
              <h2 className="text-theme-muted mb-2 font-sans text-xs font-semibold tracking-wider uppercase">
                Playback settings
              </h2>

              <div className="[&>*+*]:border-theme flex flex-col [&>*]:py-3.5 [&>*+*]:border-t">
                <SegmentedToggle
                  variant="plain-full"
                  label="Admins only skip"
                  description={
                    roomType === 'WATCH'
                      ? 'Only room admins can skip videos'
                      : 'Only room admins can skip songs'
                  }
                  checked={!settings.skipAllowed}
                  onChange={(checked) => updateSetting('skipAllowed', !checked)}
                />

                <SegmentedToggle
                  variant="plain-full"
                  name="democraticSkip"
                  label="Democratic skip"
                  description="Require votes from listeners to skip"
                  checked={settings.democraticSkip}
                  onChange={(checked) =>
                    updateSetting('democraticSkip', checked)
                  }
                />

                <SegmentedToggle
                  variant="plain-full"
                  name="removeOnPlay"
                  label="Remove played"
                  description="Remove items from the queue after they play"
                  checked={settings.removeOnPlay}
                  onChange={(checked) => updateSetting('removeOnPlay', checked)}
                />

                <SegmentedToggle
                  variant="plain-full"
                  name="allowDuplicates"
                  label="Allow duplicates"
                  description={
                    roomType === 'WATCH'
                      ? 'Allow the same video multiple times'
                      : 'Allow the same song multiple times'
                  }
                  checked={settings.allowDuplicates}
                  onChange={(checked) =>
                    updateSetting('allowDuplicates', checked)
                  }
                />

                <SegmentedToggle
                  variant="plain-full"
                  name="onlyAdminAddPlaylistItems"
                  label="Admins only add"
                  description={
                    roomType === 'WATCH'
                      ? 'Only admins can add videos'
                      : 'Only admins can add songs'
                  }
                  checked={settings.onlyAdminAddPlaylistItems}
                  onChange={(checked) => {
                    if (checked && !password) {
                      setWobblePassword(true);
                      passwordRef.current?.scrollIntoView({
                        behavior: 'smooth',
                        block: 'center',
                      });
                      return;
                    }

                    updateSetting('onlyAdminAddPlaylistItems', checked);
                  }}
                />

                <SegmentedToggle
                  variant="plain-full"
                  name="playlistImport"
                  label="Playlist import"
                  description="Allow adding playlists from links"
                  checked={settings.playlistImport}
                  onChange={(checked) =>
                    updateSetting('playlistImport', checked)
                  }
                />
              </div>
            </section>

            <section className="border-theme bg-theme-surface rounded-2xl border p-5 sm:p-6">
              <h2 className="text-theme-muted mb-3 font-sans text-xs font-semibold tracking-wider uppercase">
                Visibility
              </h2>
              <SegmentedToggle
                variant="plain-full"
                name="public"
                label="Public room"
                description={publicRoomDescription}
                disabled={!password}
                checked={settings.public}
                onChange={handlePublicRoomChange}
              />
              <Link
                to="/faq#public-unlisted"
                className="text-theme focus-visible:ring-secondary mt-3 inline-block rounded text-xs underline underline-offset-4 hover:no-underline focus-visible:ring-2 focus-visible:outline-none"
              >
                How public and unlisted rooms work
              </Link>
            </section>

            <Experiment variant={variant} when="control">
              {startRoom}
            </Experiment>
          </div>
        </div>
      </createFetcher.Form>
    </SitePage>
  );
}
