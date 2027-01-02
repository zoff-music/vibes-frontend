import { useFetcher } from '@kasperrt/smolter/preact';
import type { RoomCommandResult } from '@vibes/models';
import {
  limitGeneratedPlaylistPrompt,
  type Providers,
  providerSearchMinLength,
  type RoomV2,
} from '@vibes/models';
import {
  type AddPlaylistItemOutcome,
  parseISODuration,
  parseProviderItemLink,
  parseProviderPlaylistLink,
  type SourceType,
  useQueueStore,
} from '@vibes/shared';
import {
  getRoomLabels,
  orderedProviders,
  type PlaylistPreview,
  type ProviderItem,
  providerNames,
} from '@vibes/ui/shared';
import { useEffect, useRef, useState } from 'preact/compat';

interface AddToQueueOptions {
  room: RoomV2;
  providers: Providers;
  isVisible: boolean;
  onClose: () => void;
  generationCount: number;
  roomGenerationMaxDailyCount: number;
  roomGenerationMaxExistingPlaylistItems: number;
  hasGenerationPermission: boolean;
  isGenerating: boolean;
  onGenerationStarted: () => void;
}

export function useAddToQueue({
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
}: AddToQueueOptions) {
  const labels = getRoomLabels(room.roomType);
  const searchFetcher = useFetcher<RoomCommandResult>();
  const playlistItemFetcher = useFetcher<RoomCommandResult>();
  const generationFetcher = useFetcher<RoomCommandResult>();
  const [searchQuery, setSearchQuery] = useState('');
  const [isAIMode, setIsAIMode] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<ProviderItem[]>([]);
  const [showResults, setShowResults] = useState(false);
  const [visibleResultCount, setVisibleResultCount] = useState(15);
  const [authChannel, setAuthChannel] = useState('');
  const authListener = useRef<AbortController | null>(null);
  useEffect(() => () => authListener.current?.abort(), []);
  const searchPending = useRef(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewItem, setPreviewItem] = useState<ProviderItem | null>(null);
  const [previewPlaylist, setPreviewPlaylist] =
    useState<PlaylistPreview | null>(null);
  const [justAdded, setJustAdded] = useState(false);
  const [addOutcome, setAddOutcome] = useState<AddPlaylistItemOutcome | null>(
    null,
  );
  const [queuedPlaylistCount, setQueuedPlaylistCount] = useState(0);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const playlistItems = useQueueStore((state) => state.playlistItems);
  const playlistItemCountCutoff = roomGenerationMaxExistingPlaylistItems + 1;
  const isAbovePlaylistItemLimit =
    playlistItems.length >= playlistItemCountCutoff;
  const isAboveDailyLimit = generationCount >= roomGenerationMaxDailyCount;
  let generationUnavailableReason = '';

  if (!hasGenerationPermission) {
    generationUnavailableReason = 'Log in as room admin to fill this playlist.';
  }

  if (hasGenerationPermission && isAbovePlaylistItemLimit) {
    generationUnavailableReason = `AI fill is unavailable when the room has ${playlistItemCountCutoff} ${labels.items} or more.`;
  }

  if (hasGenerationPermission && !isAbovePlaylistItemLimit && isGenerating) {
    generationUnavailableReason = 'A playlist is already being generated.';
  }

  if (
    hasGenerationPermission &&
    !isAbovePlaylistItemLimit &&
    !isGenerating &&
    isAboveDailyLimit
  ) {
    generationUnavailableReason = `This room has used its ${roomGenerationMaxDailyCount} playlist generations for the day.`;
  }

  const canGenerate = !generationUnavailableReason;
  const isGenerationSubmitting = generationFetcher.state !== 'idle';

  useEffect(() => {
    if (canGenerate || !isAIMode || isGenerationSubmitting) return;
    setIsAIMode(false);
    setError(null);
  }, [canGenerate, isAIMode, isGenerationSubmitting]);

  const enabledSources = room.settings.enabledSources ?? [
    'youtube',
    'soundcloud',
  ];

  const providerList = orderedProviders.filter(
    (p) => (providers || []).includes(p) && enabledSources.includes(p),
  );

  const [selectedProvider, setSelectedProvider] = useState<SourceType>(
    providerList[0] ?? 'youtube',
  );

  useEffect(() => {
    if (providerList.length > 0 && !providerList.includes(selectedProvider)) {
      setSelectedProvider(providerList[0]);
      setSearchResults([]);
      setShowResults(false);
    }
  }, [providerList, selectedProvider]);

  useEffect(() => {
    if (!isVisible) {
      authListener.current?.abort();

      const timeout = setTimeout(() => {
        setSearchQuery('');
        setSearchResults([]);
        setShowResults(false);
        setIsAIMode(false);
        setPreviewItem(null);
        setPreviewPlaylist(null);
        setError(null);
        setJustAdded(false);
        setAddOutcome(null);
        setQueuedPlaylistCount(0);
      }, 300);

      return () => clearTimeout(timeout);
    }
  }, [isVisible]);

  useEffect(() => {
    if (!room.id) return;

    setSearchQuery('');
    setSearchResults([]);
    setShowResults(false);
  }, [room.id]);

  useEffect(() => {
    if (
      generationFetcher.state !== 'idle' ||
      generationFetcher.data?.intent !== 'generatePlaylist'
    ) {
      return;
    }

    if (generationFetcher.data.error || !generationFetcher.data.generation) {
      setError(
        generationFetcher.data.error ?? 'Could not start playlist generation.',
      );

      return;
    }

    setSearchQuery('');
    onGenerationStarted();
    onClose();
  }, [
    generationFetcher.data,
    generationFetcher.state,
    onClose,
    onGenerationStarted,
  ]);

  useEffect(() => {
    if (searchFetcher.state !== 'idle' || !searchFetcher.data) return;

    searchPending.current = false;
    setIsSearching(false);

    if (searchFetcher.data.error) {
      setError(searchFetcher.data.error);
      setSearchResults([]);
      setShowResults(false);

      return;
    }

    if (
      searchFetcher.data.intent === 'providerPlaylist' &&
      searchFetcher.data.playlist
    ) {
      const playlist = searchFetcher.data.playlist;
      setPreviewPlaylist({
        title: playlist.title,
        items: playlist.items.map((item) => ({
          publisher: item.publisher ?? 'Unknown',
          duration: item.duration,
          id: item.id,
          key: crypto.randomUUID(),
          providerUrl: item.providerUrl,
          playbackRestriction: item.playbackRestriction,
          source: item.source,
          thumbnailUrl: item.thumbnailUrl ?? '',
          title: item.title,
        })),
        truncated: playlist.truncated,
        skippedEmbeddingCount: playlist.skippedEmbeddingCount ?? 0,
        skippedMadeForKidsCount: playlist.skippedMadeForKidsCount ?? 0,
        skippedRoomTypeCount: playlist.skippedRoomTypeCount ?? 0,
      });

      return;
    }

    if (
      searchFetcher.data.intent === 'providerItem' &&
      searchFetcher.data.item
    ) {
      const item = searchFetcher.data.item;
      setPreviewItem({
        publisher: item.publisher ?? 'Unknown',
        duration: item.duration,
        id: item.id,
        providerUrl: item.providerUrl,
        playbackRestriction: item.playbackRestriction,
        source: item.source,
        thumbnailUrl: item.thumbnailUrl ?? '',
        title: item.title,
      });

      return;
    }

    if (
      searchFetcher.data.intent === 'search' &&
      searchFetcher.data.searchResults
    ) {
      const results: ProviderItem[] = searchFetcher.data.searchResults.map(
        (result) => ({
          publisher: result.publisher || 'Unknown',
          duration: result.duration,
          id: result.id,
          providerUrl: result.providerUrl,
          playbackRestriction:
            'playbackRestriction' in result
              ? result.playbackRestriction
              : undefined,
          source: 'source' in result ? result.source : 'youtube',
          thumbnailUrl: result.thumbnailUrl ?? '',
          title: result.title,
        }),
      );
      setSearchResults(results);
      setShowResults(true);
    }
  }, [searchFetcher.data, searchFetcher.state]);

  useEffect(() => {
    if (playlistItemFetcher.state !== 'idle' || !playlistItemFetcher.data)
      return;

    if (
      playlistItemFetcher.data.intent !== 'addPlaylistItem' &&
      playlistItemFetcher.data.intent !== 'addPlaylist'
    )
      return;

    setIsLoading(false);

    if (playlistItemFetcher.data.intent === 'addPlaylist') {
      if (
        playlistItemFetcher.data.error ||
        !playlistItemFetcher.data.addPlaylist
      ) {
        setError(
          playlistItemFetcher.data.error ?? 'Failed to add playlist to queue',
        );

        return;
      }

      setQueuedPlaylistCount(playlistItemFetcher.data.addPlaylist.queuedCount);
      setJustAdded(true);
      const timeout = window.setTimeout(onClose, 1600);

      return () => window.clearTimeout(timeout);
    }

    if (
      playlistItemFetcher.data.error ||
      !playlistItemFetcher.data.addPlaylistItem
    ) {
      setError(
        playlistItemFetcher.data.error ??
          `Failed to add ${labels.item} to queue`,
      );

      return;
    }

    const result = playlistItemFetcher.data.addPlaylistItem;
    setAddOutcome(result.outcome);
    setJustAdded(true);
    const timeout = window.setTimeout(
      onClose,
      result.outcome === 'added' ? 800 : 1600,
    );

    return () => window.clearTimeout(timeout);
  }, [
    onClose,
    playlistItemFetcher.data,
    playlistItemFetcher.state,
    labels.item,
  ]);

  const performSearch = (query: string, playlistAuthorization = '') => {
    const trimmedQuery = query.trim();

    if (!trimmedQuery) {
      setSearchResults([]);
      setShowResults(false);

      return;
    }

    if (searchPending.current) return;
    searchPending.current = true;

    setVisibleResultCount(15);
    setIsSearching(true);
    setError(null);
    setPreviewItem(null);
    setPreviewPlaylist(null);
    setSearchResults([]);
    setShowResults(false);

    const providerPlaylistLink = parseProviderPlaylistLink(trimmedQuery);

    if (providerPlaylistLink) {
      if (!room.settings.playlistImport) {
        searchPending.current = false;
        setIsSearching(false);
        setError('Playlist importing is disabled in this room');

        return;
      }

      if (!providerList.includes(providerPlaylistLink.provider)) {
        searchPending.current = false;
        setIsSearching(false);
        setError(
          `${providerNames[providerPlaylistLink.provider]} is not enabled in this room`,
        );

        return;
      }

      setAuthChannel(crypto.randomUUID());
      setSelectedProvider(providerPlaylistLink.provider);
      searchFetcher.submit(
        {
          intent: 'providerPlaylist',
          ...(playlistAuthorization && { playlistAuthorization }),
          provider: providerPlaylistLink.provider,
          ...(providerPlaylistLink.sourceId
            ? {
                sourceId: providerPlaylistLink.sourceId,
              }
            : {}),
          ...(providerPlaylistLink.providerUrl
            ? {
                providerUrl: providerPlaylistLink.providerUrl,
              }
            : {}),
        },
        {
          encType: 'application/json',
          method: 'post',
        },
      );

      return;
    }

    const providerTrackLink = parseProviderItemLink(trimmedQuery);

    if (providerTrackLink) {
      if (!providerList.includes(providerTrackLink.provider)) {
        searchPending.current = false;
        setIsSearching(false);
        setError(
          `${providerNames[providerTrackLink.provider]} is not enabled in this room`,
        );

        return;
      }

      setSelectedProvider(providerTrackLink.provider);
      searchFetcher.submit(
        {
          intent: 'providerItem',
          provider: providerTrackLink.provider,
          ...(providerTrackLink.sourceId
            ? {
                sourceId: providerTrackLink.sourceId,
              }
            : {}),
          ...(providerTrackLink.providerUrl
            ? {
                providerUrl: providerTrackLink.providerUrl,
              }
            : {}),
        },
        {
          encType: 'application/json',
          method: 'post',
        },
      );

      return;
    }

    if (trimmedQuery.length < providerSearchMinLength) {
      searchPending.current = false;
      setIsSearching(false);
      setError(
        `Enter at least ${providerSearchMinLength} characters to search`,
      );

      return;
    }

    searchFetcher.submit(
      {
        intent: 'search',
        prompt: trimmedQuery,
        provider: selectedProvider,
      },
      {
        encType: 'application/json',
        method: 'post',
      },
    );
  };

  const handleSearchChange = (query: string) => {
    authListener.current?.abort();

    setSearchQuery(isAIMode ? limitGeneratedPlaylistPrompt(query) : query);
    setError(null);
    setPreviewItem(null);
    setPreviewPlaylist(null);
    setSearchResults([]);
    setShowResults(false);

    if (!query.trim()) {
      searchPending.current = false;
      setIsSearching(false);

      return;
    }
  };

  const handleSelectResult = (playlistItem: ProviderItem) => {
    setIsLoading(true);
    const durationSec = parseISODuration(playlistItem.duration);
    playlistItemFetcher.submit(
      {
        intent: 'addPlaylistItem',
        playlistItem: {
          publisher: playlistItem.publisher,
          duration: durationSec,
          sourceId: playlistItem.id,
          sourceType: playlistItem.source,
          thumbnailUrl: playlistItem.thumbnailUrl,
          title: playlistItem.title,
          ...(playlistItem.providerUrl
            ? {
                providerUrl: playlistItem.providerUrl,
              }
            : {}),
        },
      },
      {
        encType: 'application/json',
        method: 'post',
      },
    );
  };

  const handleToggleAIMode = () => {
    if (!isAIMode && !canGenerate) {
      setError(generationUnavailableReason);

      return;
    }

    authListener.current?.abort();
    if (!isAIMode) setSearchQuery(limitGeneratedPlaylistPrompt);
    setIsAIMode(!isAIMode);
    setSearchResults([]);
    setShowResults(false);
    setPreviewItem(null);
    setPreviewPlaylist(null);
    setError(null);
  };

  const handleGenerate = () => {
    const prompt = searchQuery.trim();

    if (!prompt || isGenerationSubmitting) {
      return;
    }

    if (!canGenerate) {
      setError(generationUnavailableReason);

      return;
    }

    setError(null);
    generationFetcher.submit(
      {
        intent: 'generatePlaylist',
        prompt,
      },
      {
        encType: 'application/json',
        method: 'post',
      },
    );
  };

  const handleAdd = () => {
    if (!previewItem || justAdded) return;

    handleSelectResult(previewItem);
  };

  const handleAddPlaylist = () => {
    if (!room.settings.playlistImport) {
      setError('Playlist importing is disabled in this room');

      return;
    }

    if (!previewPlaylist || justAdded || previewPlaylist.items.length === 0)
      return;

    setIsLoading(true);
    playlistItemFetcher.submit(
      {
        intent: 'addPlaylist',
        playlist: {
          playlistItems: previewPlaylist.items.map((item) => ({
            publisher: item.publisher,
            duration: parseISODuration(item.duration),
            sourceId: item.id,
            sourceType: item.source,
            thumbnailUrl: item.thumbnailUrl,
            title: item.title,
            ...(item.providerUrl
              ? {
                  providerUrl: item.providerUrl,
                }
              : {}),
          })),
        },
      },
      {
        encType: 'application/json',
        method: 'post',
      },
    );
  };

  const handleSearch = () => {
    performSearch(searchQuery);
  };

  const handlePrimaryAction = () => {
    if (!canSubmitPrimaryAction || isPrimaryActionBusy) return;
    if (isAIMode) {
      handleGenerate();

      return;
    }

    handleSearch();
  };

  const providerPlaylistLink = parseProviderPlaylistLink(searchQuery);
  const playlistSource =
    providerPlaylistLink?.sourceId ?? providerPlaylistLink?.providerUrl;
  const providerTrackLink = parseProviderItemLink(searchQuery);
  const canSubmitSearch =
    Boolean(providerPlaylistLink) ||
    Boolean(providerTrackLink) ||
    searchQuery.trim().length >= providerSearchMinLength;
  const canSubmitPrimaryAction = isAIMode
    ? canGenerate && Boolean(searchQuery.trim())
    : canSubmitSearch;
  const isPrimaryActionBusy = isAIMode ? isGenerationSubmitting : isSearching;

  let successTitle = 'Added to Queue!';
  let successDescription = 'Everyone will hear it soon';

  if (addOutcome === 'duplicate_voted') {
    successTitle = `Already queued, voted on ${labels.item}`;
    successDescription = 'Your vote moved it up the queue';
  }

  if (addOutcome === 'duplicate_already_voted') {
    successTitle = 'Already queued, vote already counted';
    successDescription = 'Your existing vote is still counted';
  }

  if (queuedPlaylistCount > 0) {
    successTitle = `Queued ${queuedPlaylistCount} ${labels.items}`;
    successDescription = 'Items will appear as the playlist is imported';
  }

  return {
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
  };
}
