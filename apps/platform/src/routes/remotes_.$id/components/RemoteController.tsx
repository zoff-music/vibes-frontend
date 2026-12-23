import { Form, Link } from '@kasperrt/smolter/preact';
import { roomNameMaxLength } from '@vibes/models';
import { getRoomLabels } from '@vibes/ui/shared';
import {
  Button,
  CastIcon,
  CloseIcon,
  Input,
  ListenerCount,
  QueueList,
  RemoteIcon,
  SettingsIcon,
  Tooltip,
} from '@vibes/ui/web';
import { createPortal, lazy, Suspense } from 'preact/compat';
import { useRemoteController } from '../hooks/useRemoteController';
import { RemotePlaybackControls } from './RemotePlaybackControls';

const LazySearch = lazy(async () => {
  const module = await import('./SearchModal');
  return { default: module.PlaylistItemSearchModal };
});

const LazyRoomSettings = lazy(async () => {
  const module = await import('./RoomSettingsModal');
  return { default: module.RoomSettingsModal };
});

export function RemoteController() {
  const {
    loaderData,
    actionFetcher,
    roomFetcher,
    roomInput,
    showSearch,
    setShowSearch,
    showSettings,
    setShowSettings,
    remoteStatus,
    room,
    usersCount,
    currentPlaylistItem,
    isMachinePlaylistItemCurrent,
    handleRoomInputChange,
    handleVote,
    handleRemove,
    isPlaying,
    canSeek,
    queuedPlaylistItems,
  } = useRemoteController();

  if (loaderData.error || !loaderData.remote) {
    return (
      <main className="relative z-10 flex min-h-screen items-center justify-center p-4">
        <section className="border-theme bg-theme-surface w-full max-w-md rounded-2xl border p-8 text-center shadow-sm">
          <RemoteIcon className="text-theme-muted mx-auto h-10 w-10" />
          <h1 className="font-pixel text-theme mt-4 text-xl normal-case">
            Remote unavailable
          </h1>
          <p className="text-theme-muted mt-2 text-sm">{loaderData.error}</p>
          <Link
            to="/remotes/join"
            className="bg-primary text-on-primary mt-6 inline-flex h-11 w-full items-center justify-center rounded-xl px-5 text-sm font-medium transition-all hover:brightness-108"
          >
            Pair another machine
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="relative z-10 mx-auto min-h-screen w-full max-w-7xl px-3 py-6 sm:px-5 sm:py-8">
      <header className="border-theme bg-theme-surface flex items-center justify-between gap-4 rounded-2xl border px-5 py-4 shadow-xs">
        <div className="min-w-0">
          <p className="text-theme-muted text-xs font-medium">
            Controlling player
          </p>
          <h1 className="text-theme mt-0.5 truncate font-sans text-lg font-semibold tracking-normal normal-case">
            {room?.name ?? 'No room selected'}
          </h1>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {room && remoteStatus?.currentRoomId === room.id && (
            <actionFetcher.Form method="post">
              <input type="hidden" name="intent" value="partyMode" />
              <input type="hidden" name="roomId" value={room.id} />
              <input
                type="hidden"
                name="partyMode"
                value={String(!remoteStatus.partyMode)}
              />
              <Tooltip
                className="inline-flex"
                content={`${remoteStatus.partyMode ? 'Hide' : 'Show'} ${getRoomLabels(room.roomType).presentation}`}
              >
                <Button
                  type="submit"
                  size="icon"
                  variant={remoteStatus.partyMode ? 'tertiary-active' : 'ghost'}
                  aria-label={`${remoteStatus.partyMode ? 'Hide' : 'Show'} ${getRoomLabels(room.roomType).presentation}`}
                  aria-pressed={remoteStatus.partyMode}
                  disabled={
                    !remoteStatus.online || actionFetcher.state !== 'idle'
                  }
                >
                  <CastIcon className="h-5 w-5" />
                </Button>
              </Tooltip>
            </actionFetcher.Form>
          )}
          <ListenerCount
            count={usersCount}
            roomType={room?.roomType ?? 'MUSIC'}
          />
          {room && (
            <Button
              type="button"
              onClick={() => setShowSettings(true)}
              variant="ghost"
              size="icon"
              aria-label="Room settings"
            >
              <SettingsIcon className="h-5 w-5" />
            </Button>
          )}
          <Form method="post" action="/remotes/disconnect" reloadDocument>
            <Tooltip className="inline-flex" content="Disconnect remote">
              <Button
                aria-label="Disconnect remote"
                size="icon"
                type="submit"
                variant="ghost"
              >
                <CloseIcon className="h-5 w-5" />
              </Button>
            </Tooltip>
          </Form>
        </div>
      </header>

      <roomFetcher.Form
        method="post"
        className="border-theme bg-theme-surface mt-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-2xl border p-2.5 shadow-xs"
      >
        <input type="hidden" name="intent" value="changeRoom" />
        <div className="min-w-0">
          <Input
            aria-label="Room name"
            containerClassName="mb-0!"
            name="nextRoomId"
            enterKeyHint="go"
            autoCapitalize="none"
            autoComplete="off"
            onInput={handleRoomInputChange}
            placeholder="Switch room…"
            maxLength={roomNameMaxLength}
            required
            value={roomInput}
          />
        </div>
        <Button
          type="submit"
          size="field"
          variant="primary"
          disabled={roomFetcher.state !== 'idle' || !roomInput.trim()}
        >
          {roomFetcher.state === 'idle' ? 'Go' : 'Joining…'}
        </Button>
      </roomFetcher.Form>

      {!room && (
        <section className="border-theme bg-theme-surface mt-4 rounded-2xl border p-8 text-center">
          <p className="text-theme-muted text-sm">
            Enter a room name to move the controlled player.
          </p>
        </section>
      )}

      {room && (
        <div className="mt-4 grid min-w-0 items-start gap-4 lg:grid-cols-[0.85fr_1.15fr]">
          <RemotePlaybackControls
            canSeek={canSeek}
            currentPlaylistItem={currentPlaylistItem ?? null}
            fetcher={actionFetcher}
            initialPositionMs={loaderData.playback?.positionMs ?? 0}
            isMachinePlaylistItemCurrent={isMachinePlaylistItemCurrent}
            isPlaying={isPlaying}
            onAddPlaylistItem={() => setShowSearch(true)}
            {...(remoteStatus ? { remoteStatus } : {})}
            room={room}
          />

          <section className="border-theme bg-theme-surface min-w-0 rounded-2xl border p-4 shadow-xs sm:p-5">
            <h2 className="text-theme-muted mb-3 font-sans text-xs font-semibold tracking-wider uppercase">
              Up next ({queuedPlaylistItems.length})
            </h2>
            <QueueList
              playlistItems={queuedPlaylistItems}
              roomId={room.id}
              onVote={handleVote}
              {...(room.isAdmin && { onRemove: handleRemove })}
              isAdmin={room.isAdmin}
            />
          </section>
        </div>
      )}

      {room && showSearch !== undefined && (
        <Suspense
          fallback={
            <p role="status" className="sr-only">
              Loading search…
            </p>
          }
        >
          <LazySearch
            fetcher={actionFetcher}
            isOpen={showSearch}
            onClose={() => setShowSearch(false)}
            providers={loaderData.providers}
            roomId={room.id}
            roomType={room.roomType}
          />
        </Suspense>
      )}
      {/* The controller sits below the sticky site header in its own stacking context. */}
      {room &&
        showSettings &&
        typeof document !== 'undefined' &&
        createPortal(
          <Suspense
            fallback={
              <p className="sr-only" role="status">
                Loading settings…
              </p>
            }
          >
            <LazyRoomSettings
              key={room.id}
              fetcher={actionFetcher}
              onClose={() => setShowSettings(false)}
              room={room}
            />
          </Suspense>,
          document.body,
        )}
    </main>
  );
}
