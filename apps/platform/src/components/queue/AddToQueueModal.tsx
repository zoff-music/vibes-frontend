import { playlistAuthorizationUrl } from '@vibes/api';
import {
  generatedPlaylistPromptMaxLength,
  type Providers,
  type RoomV2,
} from '@vibes/models';
import {
  classNames,
  formatDuration,
  getProviderItemUrl,
  parseISODuration,
  resolvePlaylistItemThumbnail,
} from '@vibes/shared';
import { playlistPromptExamples } from '@vibes/ui/shared';
import {
  AlertCircleIcon,
  Button,
  CheckIcon,
  CloseIcon,
  GenerativeInput,
  IconButton,
  InfoIcon,
  Modal,
  PlaylistItemContextMenus,
  PlaylistItemSearchResult,
  PlusIcon,
  ProviderAttributionMark,
  ProviderIcon,
  SearchIcon,
  SparklesIcon,
  Tooltip,
} from '@vibes/ui/web';
import React from 'preact/compat';
import {
  type ProviderItem,
  playbackRestrictionLabels,
  playbackRestrictionMessages,
  providerNames,
  useAddToQueue,
} from './useAddToQueue';

interface Props {
  room: RoomV2;
  providers: Providers;
  isVisible: boolean;
  onClose: () => void;
  onOpenAdminLogin: () => void;
  generationCount: number;
  roomGenerationMaxDailyCount: number;
  roomGenerationMaxExistingPlaylistItems: number;
  hasGenerationPermission: boolean;
  isGenerating: boolean;
  onGenerationStarted: () => void;
}

export const AddToQueueModal: React.FC<Props> = ({
  room,
  providers,
  isVisible,
  onClose,
  onOpenAdminLogin,
  generationCount,
  roomGenerationMaxDailyCount,
  roomGenerationMaxExistingPlaylistItems,
  hasGenerationPermission,
  isGenerating,
  onGenerationStarted,
}) => {
  const {
    labels,
    searchFetcher,
    playlistItemFetcher,
    searchQuery,
    setSearchQuery,
    isAIMode,
    isSearching,
    searchResults,
    setSearchResults,
    showResults,
    visibleResultCount,
    setVisibleResultCount,
    authChannel,
    authListener,
    isLoading,
    error,
    previewItem,
    setPreviewItem,
    previewPlaylist,
    setPreviewPlaylist,
    justAdded,
    searchInputRef,
    isAbovePlaylistItemLimit,
    generationUnavailableReason,
    canGenerate,
    isGenerationSubmitting,
    providerList,
    selectedProvider,
    setSelectedProvider,
    performSearch,
    handleSearchChange,
    handleSelectResult,
    handleToggleAIMode,
    handleAdd,
    handleAddPlaylist,
    handlePrimaryAction,
    providerPlaylistLink,
    playlistSource,
    providerTrackLink,
    canSubmitPrimaryAction,
    isPrimaryActionBusy,
    successTitle,
    successDescription,
  } = useAddToQueue({
    room,
    providers,
    isVisible,
    onClose,
    generationCount,
    roomGenerationMaxDailyCount,
    roomGenerationMaxExistingPlaylistItems,
    hasGenerationPermission,
    isGenerating,
    onGenerationStarted,
  });

  if (!isVisible) return null;

  return (
    <Modal
      alignment="top"
      ariaLabelledBy="add-song-title"
      initialFocusRef={searchInputRef}
      isOpen={isVisible}
      onClose={onClose}
      size="lg"
    >
      {/* Header */}
      <div className="mb-4 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2
            id="add-song-title"
            className="text-theme flex min-w-0 items-center gap-2 text-base font-semibold"
          >
            <span>{isAIMode ? 'Fill playlist' : labels.add}</span>
            {!isAIMode && providerList.length === 1 && (
              <>
                <span
                  aria-hidden="true"
                  className="text-theme-subtle font-normal"
                >
                  /
                </span>
                <span className="text-theme-muted truncate font-medium">
                  {providerNames[selectedProvider]}
                </span>
              </>
            )}
          </h2>
          <p className="text-theme-muted mt-1 text-xs">
            {isAIMode
              ? 'Describe the playlist you want AI to build'
              : room.settings.playlistImport
                ? `Search by title, or paste a ${labels.item} or playlist link`
                : `Search by title, or paste a ${labels.item} link`}
          </p>
        </div>
        <IconButton
          onClick={onClose}
          variant="ghost"
          className="-mt-1 -mr-1 size-9"
          aria-label={
            isAIMode ? 'Close playlist fill' : `Close ${labels.item} search`
          }
        >
          <CloseIcon className="size-4" />
        </IconButton>
      </div>
      {/* Source switch */}
      {providerList.length > 1 && (
        <fieldset
          aria-label="Search source"
          className="choice-group border-theme bg-theme-surface mb-3 inline-grid min-w-0 auto-cols-fr grid-flow-col rounded-xl border p-0.5"
        >
          {providerList.map((p) => {
            const selected = selectedProvider === p;
            return (
              <button
                key={p}
                type="button"
                disabled={isAIMode || isPrimaryActionBusy}
                aria-pressed={selected}
                onClick={() => {
                  setSelectedProvider(p);
                  setSearchResults([]);
                  setSearchQuery('');
                  setPreviewItem(null);
                  setPreviewPlaylist(null);
                }}
                className={classNames(
                  'focus-visible:ring-secondary inline-flex h-8 cursor-pointer items-center justify-center gap-2 rounded-lg border px-2.5 text-ui font-medium transition-colors duration-150 focus-visible:ring-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50',
                  selected
                    ? 'border-theme-strong bg-theme-elevated text-theme shadow-xs'
                    : 'text-theme-muted hover:text-theme border-transparent',
                )}
              >
                <ProviderIcon provider={p} className="size-3.5" />
                {providerNames[p]}
              </button>
            );
          })}
        </fieldset>
      )}
      {/* Search Input */}
      <div className="relative mb-4">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <GenerativeInput
              active={isAIMode}
              enabled={canGenerate}
              showToggle={canGenerate}
              disabled={isGenerationSubmitting}
              hideLabel
              label={
                isAIMode
                  ? 'Playlist description'
                  : `Search ${providerNames[selectedProvider]}`
              }
              prefix={<SearchIcon className="size-4" />}
              enterKeyHint={isAIMode ? 'go' : 'search'}
              inputRef={searchInputRef}
              value={searchQuery}
              placeholder={
                isAIMode
                  ? playlistPromptExamples[room.roomType][0]
                  : `Search ${providerNames[selectedProvider]}…`
              }
              {...(isAIMode && { maxLength: generatedPlaylistPromptMaxLength })}
              onChange={handleSearchChange}
              onToggle={handleToggleAIMode}
              onSubmit={handlePrimaryAction}
              trailingContent={
                searchQuery && (
                  <IconButton
                    onClick={() => {
                      handleSearchChange('');
                      searchInputRef.current?.focus();
                    }}
                    variant="ghost"
                    aria-label="Clear search"
                    className="relative z-20 mr-1"
                  >
                    <CloseIcon className="size-4" strokeWidth={2} />
                  </IconButton>
                )
              }
            />
          </div>
          <Button
            className="h-12 w-12 shrink-0 gap-2 rounded-xl px-0! sm:w-auto sm:min-w-28 sm:px-5!"
            aria-busy={isPrimaryActionBusy}
            disabled={!canSubmitPrimaryAction || isPrimaryActionBusy}
            onClick={handlePrimaryAction}
            variant="primary"
          >
            {!isPrimaryActionBusy && !isAIMode && (
              <SearchIcon className="size-4" />
            )}
            {!isPrimaryActionBusy && isAIMode && (
              <SparklesIcon className="h-5 w-5" />
            )}
            {isPrimaryActionBusy && (
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
            )}
            <span className="sr-only whitespace-nowrap sm:not-sr-only">
              {isPrimaryActionBusy
                ? isAIMode
                  ? 'Generating…'
                  : 'Searching…'
                : isAIMode
                  ? 'Generate'
                  : 'Search'}
            </span>
          </Button>
        </div>

        {canGenerate && (
          <p
            aria-hidden={!isAIMode}
            className={classNames(
              'mt-2 text-right text-theme-subtle text-xs tabular-nums',
              !isAIMode && 'invisible',
            )}
          >
            {searchQuery.length}/{generatedPlaylistPromptMaxLength}
          </p>
        )}

        {/* SoundCloud Disclaimer */}
        {selectedProvider === 'soundcloud' && (
          <div className="motion-safe:animate-slide-down mt-3 flex gap-2.5 rounded-xl border border-orange-400/25 bg-orange-400/8 px-3 py-2.5">
            <InfoIcon className="mt-0.5 size-4 shrink-0 text-orange-500 dark:text-orange-400" />
            <p className="text-theme-muted text-xs leading-relaxed">
              Some SoundCloud searches come back empty because of rights or
              copyright restrictions on certain tracks.
            </p>
          </div>
        )}

        {!canGenerate && !isAbovePlaylistItemLimit && (
          <p className="text-theme-muted mt-3 text-xs">
            {generationUnavailableReason}
          </p>
        )}

        {error && (
          <div className="animate-slide-down text-error mt-3 flex items-start gap-2 text-sm">
            <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              {error}
              {providerPlaylistLink &&
                playlistSource &&
                authChannel &&
                searchFetcher.data?.error === error &&
                searchFetcher.data.errorAction === 'playlistAuth' && (
                  <a
                    className="ml-1 underline"
                    href={playlistAuthorizationUrl(
                      providerPlaylistLink.provider,
                      playlistSource,
                      { channel: authChannel },
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      authListener.current?.abort();
                      const controller = new AbortController();
                      authListener.current = controller;
                      window.addEventListener(
                        'storage',
                        (event) => {
                          if (
                            event.storageArea !== localStorage ||
                            event.key !== `web-${authChannel}` ||
                            event.newValue !== 'complete'
                          )
                            return;
                          controller.abort();
                          performSearch(searchQuery, `web-${authChannel}`);
                        },
                        { signal: controller.signal },
                      );
                    }}
                  >
                    Authenticate
                  </a>
                )}
              {playlistItemFetcher.data?.error === error &&
                playlistItemFetcher.data.errorAction === 'adminLogin' && (
                  <button
                    type="button"
                    className="ml-1 underline underline-offset-4 focus-visible:outline-2"
                    onClick={onOpenAdminLogin}
                  >
                    Log in as room admin
                  </button>
                )}
            </span>
          </div>
        )}

        {/* Search Results Dropdown */}
        {!isAIMode &&
          showResults &&
          searchResults.length > 0 &&
          !isLoading &&
          !justAdded && (
            <div className="animate-scale-in border-theme bg-theme-surface mt-3 max-h-[min(32rem,60dvh)] w-full overflow-hidden overflow-y-auto overscroll-contain rounded-xl border">
              <PlaylistItemContextMenus action="add" label={labels.add}>
                {searchResults.slice(0, visibleResultCount).map((result) => (
                  <PlaylistItemSearchResult
                    key={result.id}
                    title={result.title}
                    publisher={result.publisher}
                    thumbnailUrl={result.thumbnailUrl}
                    {...(result.duration && {
                      durationSeconds: parseISODuration(result.duration),
                    })}
                    onSelect={() => handleSelectResult(result)}
                  >
                    <PlaybackRestrictionNotice result={result} />
                  </PlaylistItemSearchResult>
                ))}
              </PlaylistItemContextMenus>
              {visibleResultCount < searchResults.length && (
                <Button
                  variant="tertiary"
                  className="my-3 w-full"
                  onClick={() => setVisibleResultCount((count) => count + 15)}
                >
                  Show more results
                </Button>
              )}
            </div>
          )}
      </div>
      {/* Loading State */}
      {isSearching &&
        !previewItem &&
        !previewPlaylist &&
        (providerTrackLink || providerPlaylistLink) && (
          <div className="animate-scale-in border-theme bg-theme-surface text-theme-muted flex items-center justify-center gap-3 rounded-xl border p-6 text-sm">
            <div className="border-theme border-t-secondary size-4 animate-spin rounded-full border-2" />
            Loading preview…
          </div>
        )}
      {/* Video Preview */}
      {previewItem && !justAdded && (
        <div className="animate-scale-in border-theme bg-theme-surface mb-4 rounded-xl border py-3 pr-2 pl-3">
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="relative shrink-0">
              <img
                src={resolvePlaylistItemThumbnail(previewItem.thumbnailUrl)}
                alt={previewItem.title}
                width={128}
                height={96}
                decoding="async"
                className="border-theme bg-theme-surface h-16 w-22 rounded-lg border object-cover sm:h-20 sm:w-28"
              />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="font-body text-theme mb-1 line-clamp-2 text-sm leading-snug normal-case">
                {previewItem.title}
              </h3>
              <div className="text-theme-muted flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs">
                <span className="line-clamp-1 min-w-0">
                  {previewItem.publisher}
                </span>
                {previewItem.duration && (
                  <>
                    <span aria-hidden="true" className="text-theme-subtle">
                      ·
                    </span>
                    <span className="shrink-0 tabular-nums">
                      {formatDuration(parseISODuration(previewItem.duration))}
                    </span>
                  </>
                )}
              </div>
              <PlaybackRestrictionNotice result={previewItem} />
            </div>
            <ProviderAttribution result={previewItem} />
          </div>
        </div>
      )}
      {previewPlaylist && !justAdded && (
        <div className="animate-scale-in border-theme bg-theme-surface mb-4 overflow-hidden rounded-xl border">
          <div className="border-theme border-b p-4">
            <h3 className="text-theme text-sm">
              {previewPlaylist.title ?? 'Playlist ready to import'}
            </h3>
            <p className="text-theme-muted mt-1 text-xs">
              {previewPlaylist.items.length} {labels.items} found
            </p>
            {previewPlaylist.skippedEmbeddingCount > 0 && (
              <p role="status" className="text-theme-muted mt-2 text-xs">
                Skipped {previewPlaylist.skippedEmbeddingCount} {labels.items}{' '}
                because YouTube does not allow them to play in embedded players.
              </p>
            )}
            {previewPlaylist.skippedMadeForKidsCount > 0 && (
              <p role="status" className="text-theme-muted mt-2 text-xs">
                Skipped {previewPlaylist.skippedMadeForKidsCount} videos marked
                as made for kids on YouTube. Zoff does not support these videos.
              </p>
            )}
            {previewPlaylist.skippedRoomTypeCount > 0 && (
              <p role="status" className="text-theme-muted mt-2 text-xs">
                Skipped {previewPlaylist.skippedRoomTypeCount} non-music videos.
                Use a Watch room to import videos from other categories.
              </p>
            )}
            {previewPlaylist.truncated && (
              <p className="mt-2 text-xs text-orange-400">
                Only the first 5,000 playlist entries are checked. Eligible
                items from those entries will be imported.
              </p>
            )}
          </div>
          <div className="max-h-72 overflow-y-auto">
            {previewPlaylist.items.slice(0, 100).map((item, index) => (
              <div
                key={item.key}
                className="border-theme flex items-center gap-3 border-t py-2 pr-1.5 pl-4 first:border-t-0"
              >
                <span className="text-theme-subtle w-6 shrink-0 text-right text-xs">
                  {index + 1}
                </span>
                <img
                  src={resolvePlaylistItemThumbnail(item.thumbnailUrl)}
                  alt=""
                  width={48}
                  height={48}
                  loading="lazy"
                  decoding="async"
                  className="border-theme h-12 w-12 shrink-0 rounded-lg border object-cover"
                />

                <div className="min-w-0 flex-1">
                  <p className="text-theme truncate text-xs">{item.title}</p>
                  <p className="text-theme-muted mt-1 truncate text-xs">
                    {item.publisher}
                  </p>
                  <PlaybackRestrictionNotice result={item} />
                </div>
                <ProviderAttribution result={item} />
              </div>
            ))}
          </div>
          {previewPlaylist.items.length > 100 && (
            <p className="border-theme text-theme-muted border-t p-4 text-center text-xs">
              and {(previewPlaylist.items.length - 100).toLocaleString()} more
            </p>
          )}
        </div>
      )}
      {/* Success State */}
      {justAdded && (
        <div className="animate-scale-in border-secondary/30 bg-secondary/8 flex items-center gap-4 rounded-xl border p-4">
          <div className="bg-secondary/15 inline-flex size-11 shrink-0 items-center justify-center rounded-full">
            <CheckIcon className="dark:text-secondary size-5 text-cyan-700" />
          </div>
          <div className="min-w-0">
            <h3 className="text-theme text-sm font-semibold">{successTitle}</h3>
            <p className="text-theme-muted mt-0.5 text-xs">
              {successDescription}
            </p>
          </div>
        </div>
      )}
      {/* Action Buttons */}
      {previewItem && !justAdded && (
        <div className="flex justify-end gap-2">
          <Button onClick={onClose} variant="ghost">
            Cancel
          </Button>
          <Button
            onClick={handleAdd}
            disabled={isLoading}
            variant="primary"
            className="gap-2"
          >
            {isLoading && (
              <>
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                <span>Adding...</span>
              </>
            )}
            {!isLoading && (
              <>
                <PlusIcon className="size-4" />
                <span>Add to queue</span>
              </>
            )}
          </Button>
        </div>
      )}
      {previewPlaylist && !justAdded && (
        <div className="flex justify-end gap-2">
          <Button onClick={onClose} variant="ghost">
            Cancel
          </Button>
          <Button
            onClick={handleAddPlaylist}
            disabled={isLoading || previewPlaylist.items.length === 0}
            variant="primary"
            className="gap-2"
          >
            {isLoading && (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
            )}
            {!isLoading && <PlusIcon className="size-4" />}
            <span>
              {isLoading
                ? 'Adding playlist...'
                : `Add all ${previewPlaylist.items.length}`}
            </span>
          </Button>
        </div>
      )}
    </Modal>
  );
};

interface ProviderAttributionProps {
  result: ProviderItem;
}

const ProviderAttribution: React.FC<ProviderAttributionProps> = ({
  result,
}) => {
  const providerUrl = getProviderItemUrl(
    result.source,
    result.id,
    result.providerUrl,
  );

  return (
    <ProviderAttributionMark
      provider={result.source}
      title={result.title}
      {...(providerUrl && { href: providerUrl })}
    />
  );
};

interface PlaybackRestrictionNoticeProps {
  result: ProviderItem;
}

const PlaybackRestrictionNotice: React.FC<PlaybackRestrictionNoticeProps> = ({
  result,
}) => {
  if (!result.playbackRestriction) return null;

  const message =
    result.source === 'soundcloud' && result.playbackRestriction === 'embedding'
      ? 'SoundCloud does not offer full embedded playback for this track. Preview-only and restricted tracks cannot be added.'
      : playbackRestrictionMessages[result.playbackRestriction];

  if (result.playbackRestriction === 'age') {
    return (
      <Tooltip className="mt-1 w-fit" content={message} side="bottom">
        <span
          aria-label={message}
          className="font-pixel text-3xs relative flex h-5 w-5 items-center justify-center overflow-hidden rounded-full border border-orange-400 text-orange-400"
          role="img"
        >
          18
          <span className="absolute h-px w-6 rotate-45 bg-orange-400" />
        </span>
      </Tooltip>
    );
  }

  if (result.playbackRestriction === 'region') {
    return (
      <Tooltip className="mt-1 w-fit" content={message} side="bottom">
        <span
          aria-label={message}
          className="relative flex h-5 w-5 items-center justify-center overflow-hidden rounded-full border border-orange-400 text-orange-400"
          role="img"
        >
          <span className="relative h-3 w-3 rounded-full border border-orange-400">
            <span className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-orange-400" />
            <span className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-orange-400" />
          </span>
          <span className="absolute h-px w-6 rotate-45 bg-orange-400" />
        </span>
      </Tooltip>
    );
  }

  return (
    <Tooltip className="mt-1 w-fit" content={message} side="bottom">
      <span
        aria-label={message}
        className="font-pixel text-3xs flex h-5 items-center gap-1 rounded-full border border-orange-400 px-1.5 text-orange-400"
        role="img"
      >
        <InfoIcon className="h-3 w-3 shrink-0" />
        <span>{playbackRestrictionLabels[result.playbackRestriction]}</span>
      </span>
    </Tooltip>
  );
};
