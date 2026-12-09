import { useFetcher } from '@kasperrt/smolter/preact';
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
  parseProviderItemLink,
  parseProviderPlaylistLink,
  type SourceType,
  safeWrapAsync,
  showToast,
  useQueueStore,
} from '@vibes/shared';
import { getRoomLabels } from '@vibes/ui/shared';
import {
  AlertCircleIcon,
  CheckIcon,
  CloseIcon,
  PlayIcon,
  PlaylistItemArtwork,
  PlusIcon,
  ProviderAttributionMark,
  SearchIcon,
  SoundCloudIcon,
  SparklesIcon,
  YouTubeIcon,
} from '@vibes/ui/web';
import type { ComponentChildren } from 'preact';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'preact/compat';
import {
  FormRow,
  FormSection,
  PushButton,
  textField,
} from '../../../components/desktop/controls';
import { desktopAddFieldId } from '../../../components/desktop/DesktopToolbar';
import {
  focusRing,
  sectionLabel,
  sidebarRow,
  sidebarRowSelected,
  toolButton,
  toolIdle,
} from '../../../components/desktop/desktopStyles';
import { LibraryIcon } from '../../../components/desktop/LibraryIcon';
import { roomToneText } from '../../../components/desktop/roomTone';
import {
  MINIMUM_SEARCH_QUERY_LENGTH,
  type PlaylistPreview,
  type ProviderItem,
  playbackRestrictionMessages,
  providerNames,
} from '../../../components/queue/useAddToQueue';
import { useDesktopUiStore } from '../../../stores/desktopUiStore';
import { popupMenu, separator } from '../../../utils/desktopBridge';
import type { RoomActionData } from '../utils/actions/clientAction';
import {
  type AddModalTab,
  defaultAddTab,
  resolveRoomProviders,
  searchProviderForTab,
} from '../utils/desktopAddSearch';

interface DesktopAddPageProps {
  room: RoomV2;
  providers: Providers;
  onClose: () => void;
  onOpenAdminLogin: () => void;
  onOpenRoomSettings: () => void;
  generationCount: number;
  roomGenerationMaxDailyCount: number;
  roomGenerationMaxExistingPlaylistItems: number;
  hasGenerationPermission: boolean;
  isGenerating: boolean;
  onGenerationStarted: () => void;
}

interface ProviderSearchBucket {
  query: string;
  results: ProviderItem[];
  error: string | null;
  searched: boolean;
}

const EMPTY_BUCKET: ProviderSearchBucket = {
  query: '',
  results: [],
  error: null,
  searched: false,
};

const SEARCH_DELAY_MS = 320;
const PAGE_SIZE = 25;

const aiSuggestions = {
  MUSIC: [
    'Late-night synthwave for a rainy drive',
    'Sunday morning coffee jazz',
    '2000s indie anthems',
  ],
  WATCH: [
    'A trip through the solar system',
    'Classic stand-up sets',
    'Lo-fi cooking videos',
  ],
} as const;

function mapSearchResults(
  data: RoomActionData | undefined,
  fallbackSource: SourceType,
): ProviderItem[] {
  if (data?.intent !== 'search' || !data.searchResults) return [];
  return data.searchResults.map((result) => ({
    publisher: result.publisher || 'Unknown',
    duration: result.duration,
    id: result.id,
    providerUrl: result.providerUrl,
    playbackRestriction:
      'playbackRestriction' in result ? result.playbackRestriction : undefined,
    source:
      'source' in result && result.source ? result.source : fallbackSource,
    thumbnailUrl: result.thumbnailUrl ?? '',
    title: result.title,
  }));
}

function tabBreadcrumbLabel(tab: AddModalTab): string {
  if (tab === 'youtube') return 'YouTube';
  if (tab === 'soundcloud') return 'SoundCloud';
  if (tab === 'link') return 'Link or Playlist';
  return 'Fill with AI';
}

/**
 * Floating two-pane Add Song / Add Video modal matching Zoff Desktop Settings:
 * single-source YouTube or SoundCloud search in the sidebar, Link/Playlist
 * import, Fill with AI, sticky search bar, and zero layout shift on the room.
 */
export function DesktopAddPage({
  room,
  providers,
  onClose,
  onOpenAdminLogin,
  onOpenRoomSettings,
  generationCount,
  roomGenerationMaxDailyCount,
  roomGenerationMaxExistingPlaylistItems,
  hasGenerationPermission,
  isGenerating,
  onGenerationStarted,
}: DesktopAddPageProps) {
  const labels = getRoomLabels(room.roomType);
  const query = useDesktopUiStore((state) => state.addQuery);
  const setQuery = useDesktopUiStore((state) => state.setAddQuery);
  const playlistItems = useQueueStore((state) => state.playlistItems);

  const { available, enabled, disabled } = useMemo(
    () =>
      resolveRoomProviders(
        room.roomType,
        providers,
        room.settings.enabledSources,
      ),
    [providers, room.roomType, room.settings.enabledSources],
  );

  const [activeTab, setActiveTab] = useState<AddModalTab>(() =>
    defaultAddTab(enabled),
  );
  const [visibleCount, setVisibleCount] = useState<Record<SourceType, number>>({
    youtube: PAGE_SIZE,
    soundcloud: PAGE_SIZE,
  });
  const [buckets, setBuckets] = useState<
    Record<SourceType, ProviderSearchBucket>
  >({
    youtube: EMPTY_BUCKET,
    soundcloud: EMPTY_BUCKET,
  });
  const [previewItem, setPreviewItem] = useState<ProviderItem | null>(null);
  const [previewPlaylist, setPreviewPlaylist] =
    useState<PlaylistPreview | null>(null);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [linkDisabledProvider, setLinkDisabledProvider] =
    useState<SourceType | null>(null);
  const [addError, setAddError] = useState<string | null>(null);
  const [authChannel, setAuthChannel] = useState('');
  const [addedIds, setAddedIds] = useState<ReadonlySet<string>>(new Set());
  const [pendingId, setPendingId] = useState<string | null>(null);

  const dialogRef = useRef<HTMLDivElement>(null);
  const contentScrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const backdropPressRef = useRef(false);
  const authListener = useRef<AbortController | null>(null);
  const submittedItemId = useRef<string | null>(null);
  const submittedSearchRef = useRef<{
    provider: SourceType;
    query: string;
  } | null>(null);
  const lastAutoSearchRef = useRef<Record<SourceType, string>>({
    youtube: '',
    soundcloud: '',
  });
  const lastLinkRef = useRef('');
  const lastSearchDataRef = useRef<RoomActionData | undefined>(undefined);
  const lastAddedDataRef = useRef<RoomActionData | undefined>(undefined);
  const lastGenerationDataRef = useRef<RoomActionData | undefined>(undefined);

  const searchFetcher = useFetcher<RoomActionData>();
  const linkFetcher = useFetcher<RoomActionData>();
  const playlistItemFetcher = useFetcher<RoomActionData>();
  const generationFetcher = useFetcher<RoomActionData>();

  const actionUrl = `/${encodeURIComponent(room.id)}`;
  const trimmed = query.trim();
  const providerPlaylistLink = parseProviderPlaylistLink(trimmed);
  const providerTrackLink = parseProviderItemLink(trimmed);
  const isLinkQuery = Boolean(providerPlaylistLink || providerTrackLink);
  const playlistSource =
    providerPlaylistLink?.sourceId ?? providerPlaylistLink?.providerUrl;

  const activeProvider = searchProviderForTab(activeTab, enabled);
  const hasSources = enabled.length > 0;
  const linkLabel = room.settings.playlistImport ? 'Link or Playlist' : 'Link';

  // A room-type change must not leave a hidden source selected.
  useEffect(() => {
    if (
      (activeTab === 'youtube' || activeTab === 'soundcloud') &&
      !available.includes(activeTab)
    ) {
      setActiveTab(enabled[0] ?? available[0] ?? 'link');
    }
  }, [activeTab, available, enabled]);
  const isDisabledProviderTab =
    (activeTab === 'youtube' || activeTab === 'soundcloud') &&
    disabled.includes(activeTab);

  // Clean up OAuth storage listener on unmount.
  useEffect(() => () => authListener.current?.abort(), []);

  // Reset search query when switching rooms.
  useEffect(() => {
    if (room.id) setQuery('');
  }, [room.id, setQuery]);

  // Focus search input when opening or switching to a search/link tab.
  useEffect(() => {
    if (activeTab === 'ai' || isDisabledProviderTab) return;
    inputRef.current?.focus();
  }, [activeTab, isDisabledProviderTab]);

  // Scroll body to top when switching tabs.
  useEffect(() => {
    if (!activeTab) return;
    contentScrollRef.current?.scrollTo({ top: 0 });
  }, [activeTab]);

  const dismiss = useCallback(() => {
    const focused = document.activeElement;
    if (
      focused instanceof HTMLElement &&
      dialogRef.current?.contains(focused)
    ) {
      focused.blur();
    }
    onClose();
  }, [onClose]);

  // Global keyboard shortcuts while the modal is open: Esc, Cmd+F, and "/".
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing) return;

      const isFind =
        event.key.toLowerCase() === 'f' &&
        (event.metaKey || event.ctrlKey) &&
        !event.altKey &&
        !event.shiftKey;
      const isSlash =
        event.key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey;

      if (isFind || isSlash) {
        const target = event.target;
        const inField =
          target instanceof HTMLElement &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.isContentEditable);
        if (isSlash && inField) return;
        if (activeTab !== 'ai' && !isDisabledProviderTab) {
          event.preventDefault();
          inputRef.current?.focus();
          inputRef.current?.select();
        }
        return;
      }

      if (event.key === 'Escape') {
        if (event.repeat) return;
        const target = event.target;
        if (target === inputRef.current && query.trim().length > 0) {
          event.preventDefault();
          setQuery('');
          return;
        }
        event.preventDefault();
        dismiss();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeTab, dismiss, isDisabledProviderTab, query, setQuery]);

  // Sync single-provider search responses into that provider's cache bucket.
  useEffect(() => {
    if (searchFetcher.state !== 'idle' || !searchFetcher.data) return;
    if (searchFetcher.data === lastSearchDataRef.current) return;
    lastSearchDataRef.current = searchFetcher.data;

    const pending = submittedSearchRef.current;
    if (!pending) return;

    const data = searchFetcher.data;
    if (data.error) {
      setBuckets((prev) => ({
        ...prev,
        [pending.provider]: {
          query: pending.query,
          results: [],
          error:
            data.error ??
            `Could not search ${providerNames[pending.provider]}.`,
          searched: true,
        },
      }));
      return;
    }

    setBuckets((prev) => ({
      ...prev,
      [pending.provider]: {
        query: pending.query,
        results: mapSearchResults(data, pending.provider),
        error: null,
        searched: true,
      },
    }));
  }, [searchFetcher.data, searchFetcher.state]);

  // Sync link / playlist preview responses.
  useEffect(() => {
    if (linkFetcher.state !== 'idle' || !linkFetcher.data) return;
    const data = linkFetcher.data;
    if (data.error) {
      setLinkError(data.error);
      setPreviewItem(null);
      setPreviewPlaylist(null);
      return;
    }
    if (data.intent === 'providerPlaylist' && data.playlist) {
      const playlist = data.playlist;
      setLinkError(null);
      setPreviewItem(null);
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
    if (data.intent === 'providerItem' && data.item) {
      const item = data.item;
      setLinkError(null);
      setPreviewPlaylist(null);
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
    }
  }, [linkFetcher.data, linkFetcher.state]);

  // Sync add item / add playlist responses.
  useEffect(() => {
    if (playlistItemFetcher.state !== 'idle' || !playlistItemFetcher.data) {
      return;
    }
    if (playlistItemFetcher.data === lastAddedDataRef.current) return;
    lastAddedDataRef.current = playlistItemFetcher.data;

    const data = playlistItemFetcher.data;
    setPendingId(null);

    if (data.intent === 'addPlaylist') {
      if (data.error || !data.addPlaylist) {
        setAddError(data.error ?? 'Failed to add playlist to queue');
        return;
      }
      setAddError(null);
      setPreviewPlaylist(null);
      showToast(
        `Queued ${data.addPlaylist.queuedCount} ${labels.items}`,
        'success',
      );
      return;
    }

    if (data.intent === 'addPlaylistItem') {
      if (data.error || !data.addPlaylistItem) {
        setAddError(data.error ?? `Failed to add ${labels.item} to queue`);
        return;
      }
      setAddError(null);
      const addedId = submittedItemId.current;
      if (addedId) {
        setAddedIds((prev) => new Set(prev).add(addedId));
      }
      const outcome = data.addPlaylistItem.outcome;
      if (outcome === 'duplicate_voted') {
        showToast(`Already queued, voted on ${labels.item}`, 'success');
      } else if (outcome === 'duplicate_already_voted') {
        showToast('Already queued, vote already counted', 'info');
      } else {
        showToast('Added to Queue!', 'success');
      }
    }
  }, [
    labels.item,
    labels.items,
    playlistItemFetcher.data,
    playlistItemFetcher.state,
  ]);

  // Sync AI playlist generation responses.
  useEffect(() => {
    if (generationFetcher.state !== 'idle' || !generationFetcher.data) return;
    if (generationFetcher.data === lastGenerationDataRef.current) return;
    lastGenerationDataRef.current = generationFetcher.data;

    const data = generationFetcher.data;
    if (data.intent !== 'generatePlaylist') return;

    if (data.error || !data.generation) {
      setAddError(data.error ?? 'Could not start playlist generation.');
      return;
    }
    setAddError(null);
    setQuery('');
    onGenerationStarted();
    onClose();
  }, [
    generationFetcher.data,
    generationFetcher.state,
    onClose,
    onGenerationStarted,
    setQuery,
  ]);

  const runLinkLookup = useCallback(
    (raw: string, playlistAuthorization = '') => {
      const playlistLink = parseProviderPlaylistLink(raw);
      setLinkError(null);
      setLinkDisabledProvider(null);
      setAddError(null);
      setPreviewItem(null);
      setPreviewPlaylist(null);

      if (playlistLink) {
        if (!room.settings.playlistImport) {
          setLinkError('Playlist importing is disabled in this room.');
          return;
        }
        if (!enabled.includes(playlistLink.provider)) {
          if (disabled.includes(playlistLink.provider)) {
            setLinkDisabledProvider(playlistLink.provider);
          }
          setLinkError(
            `${providerNames[playlistLink.provider]} is not enabled in this room.`,
          );
          return;
        }
        setAuthChannel(crypto.randomUUID());
        linkFetcher.submit(
          {
            intent: 'providerPlaylist',
            ...(playlistAuthorization && { playlistAuthorization }),
            provider: playlistLink.provider,
            ...(playlistLink.sourceId && { sourceId: playlistLink.sourceId }),
            ...(playlistLink.providerUrl && {
              providerUrl: playlistLink.providerUrl,
            }),
          },
          { action: actionUrl, encType: 'application/json', method: 'post' },
        );
        return;
      }

      const trackLink = parseProviderItemLink(raw);
      if (!trackLink) return;
      if (!enabled.includes(trackLink.provider)) {
        if (disabled.includes(trackLink.provider)) {
          setLinkDisabledProvider(trackLink.provider);
        }
        setLinkError(
          `${providerNames[trackLink.provider]} is not enabled in this room.`,
        );
        return;
      }
      linkFetcher.submit(
        {
          intent: 'providerItem',
          provider: trackLink.provider,
          ...(trackLink.sourceId && { sourceId: trackLink.sourceId }),
          ...(trackLink.providerUrl && { providerUrl: trackLink.providerUrl }),
        },
        { action: actionUrl, encType: 'application/json', method: 'post' },
      );
    },
    [actionUrl, disabled, enabled, linkFetcher, room.settings.playlistImport],
  );

  const runSingleProviderSearch = useCallback(
    (provider: SourceType, raw: string) => {
      setLinkError(null);
      setLinkDisabledProvider(null);
      setAddError(null);
      setPreviewItem(null);
      setPreviewPlaylist(null);
      lastLinkRef.current = '';
      lastAutoSearchRef.current[provider] = raw;
      submittedSearchRef.current = { provider, query: raw };
      setVisibleCount((prev) => ({ ...prev, [provider]: PAGE_SIZE }));
      searchFetcher.submit(
        { intent: 'search', prompt: raw, provider },
        { action: actionUrl, encType: 'application/json', method: 'post' },
      );
    },
    [actionUrl, searchFetcher],
  );

  const actionsRef = useRef({ runLinkLookup, runSingleProviderSearch });
  actionsRef.current = { runLinkLookup, runSingleProviderSearch };

  // Debounced search for the single active provider (never both at once).
  useEffect(() => {
    if (activeTab === 'ai' || isDisabledProviderTab) return;

    if (!trimmed) {
      submittedSearchRef.current = null;
      lastAutoSearchRef.current = { youtube: '', soundcloud: '' };
      lastLinkRef.current = '';
      setBuckets({ youtube: EMPTY_BUCKET, soundcloud: EMPTY_BUCKET });
      setPreviewItem(null);
      setPreviewPlaylist(null);
      setLinkError(null);
      setLinkDisabledProvider(null);
      setAddError(null);
      return;
    }

    if (isLinkQuery) {
      if (lastLinkRef.current === trimmed) return;
      lastLinkRef.current = trimmed;
      actionsRef.current.runLinkLookup(trimmed);
      return;
    }

    if (activeTab === 'link') {
      setPreviewItem(null);
      setPreviewPlaylist(null);
      return;
    }

    if (trimmed.length < MINIMUM_SEARCH_QUERY_LENGTH) {
      submittedSearchRef.current = null;
      lastAutoSearchRef.current = { youtube: '', soundcloud: '' };
      setBuckets({ youtube: EMPTY_BUCKET, soundcloud: EMPTY_BUCKET });
      setPreviewItem(null);
      setPreviewPlaylist(null);
      setLinkError(null);
      return;
    }

    if (!activeProvider) return;

    // Never re-run for the same provider + query (including on errors; use Retry/Search).
    if (lastAutoSearchRef.current[activeProvider] === trimmed) {
      return;
    }

    const timer = window.setTimeout(() => {
      actionsRef.current.runSingleProviderSearch(activeProvider, trimmed);
    }, SEARCH_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [activeProvider, activeTab, isDisabledProviderTab, isLinkQuery, trimmed]);

  const handleManualSearch = () => {
    if (!trimmed) return;
    if (isLinkQuery) {
      lastLinkRef.current = trimmed;
      runLinkLookup(trimmed);
      return;
    }
    if (activeTab === 'link') {
      setLinkError(
        `Paste a valid ${enabled.map((p) => providerNames[p]).join(' or ')} link.`,
      );
      return;
    }
    if (trimmed.length < MINIMUM_SEARCH_QUERY_LENGTH) {
      setAddError(
        `Enter at least ${MINIMUM_SEARCH_QUERY_LENGTH} characters to search.`,
      );
      return;
    }
    if (!activeProvider) return;
    runSingleProviderSearch(activeProvider, trimmed);
  };

  const addItem = (item: ProviderItem) => {
    if (
      !enabled.includes(item.source) ||
      playlistItemFetcher.state !== 'idle' ||
      addedIds.has(item.id)
    )
      return;
    submittedItemId.current = item.id;
    setPendingId(item.id);
    setAddError(null);
    playlistItemFetcher.submit(
      {
        intent: 'addPlaylistItem',
        playlistItem: {
          publisher: item.publisher,
          duration: parseISODuration(item.duration),
          sourceId: item.id,
          sourceType: item.source,
          thumbnailUrl: item.thumbnailUrl,
          title: item.title,
          ...(item.providerUrl && { providerUrl: item.providerUrl }),
        },
      },
      { action: actionUrl, encType: 'application/json', method: 'post' },
    );
  };

  const addPlaylist = () => {
    if (
      !room.settings.playlistImport ||
      !previewPlaylist ||
      previewPlaylist.items.length === 0 ||
      previewPlaylist.items.some((item) => !enabled.includes(item.source)) ||
      playlistItemFetcher.state !== 'idle'
    ) {
      return;
    }
    setAddError(null);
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
            ...(item.providerUrl && { providerUrl: item.providerUrl }),
          })),
        },
      },
      { action: actionUrl, encType: 'application/json', method: 'post' },
    );
  };

  // AI generation availability mirrors useAddToQueue.
  const playlistItemCountCutoff = roomGenerationMaxExistingPlaylistItems + 1;
  const isAbovePlaylistItemLimit =
    playlistItems.length >= playlistItemCountCutoff;
  const isAboveDailyLimit = generationCount >= roomGenerationMaxDailyCount;
  let generationUnavailableReason = '';
  if (!hasSources) {
    generationUnavailableReason =
      'Enable a source in Room Settings before filling the queue.';
  } else if (!hasGenerationPermission) {
    generationUnavailableReason = 'Log in as room admin to fill this playlist.';
  } else if (isAbovePlaylistItemLimit) {
    generationUnavailableReason = `AI fill is unavailable when the room has ${playlistItemCountCutoff} ${labels.items} or more.`;
  } else if (isGenerating) {
    generationUnavailableReason = 'A playlist is already being generated.';
  } else if (isAboveDailyLimit) {
    generationUnavailableReason = `This room has used its ${roomGenerationMaxDailyCount} playlist generations for the day.`;
  }
  const canGenerate = !generationUnavailableReason;
  const isGenerationSubmitting = generationFetcher.state !== 'idle';

  const isSearchingProvider = searchFetcher.state !== 'idle';
  const searchingProvider = isSearchingProvider
    ? (submittedSearchRef.current?.provider ?? null)
    : null;
  const linkSearching = linkFetcher.state !== 'idle';
  const isAdding = playlistItemFetcher.state !== 'idle';
  const isBusy =
    linkSearching ||
    (activeProvider !== null && searchingProvider === activeProvider);

  const ytCount =
    buckets.youtube.query === trimmed &&
    buckets.youtube.searched &&
    !buckets.youtube.error
      ? buckets.youtube.results.length
      : null;
  const scCount =
    buckets.soundcloud.query === trimmed &&
    buckets.soundcloud.searched &&
    !buckets.soundcloud.error
      ? buckets.soundcloud.results.length
      : null;

  const needsAdmin =
    playlistItemFetcher.data?.error === addError &&
    playlistItemFetcher.data?.errorAction === 'adminLogin';
  const needsPlaylistAuth =
    Boolean(providerPlaylistLink && playlistSource && authChannel) &&
    linkFetcher.data?.error === linkError &&
    linkFetcher.data?.errorAction === 'playlistAuth';

  const activeError = addError ?? linkError;
  const showSearchBar =
    hasSources && activeTab !== 'ai' && !isDisabledProviderTab;
  const placeholder =
    activeTab === 'link'
      ? `Paste a ${enabled.map((p) => providerNames[p]).join(' or ')} link…`
      : `Search ${providerNames[activeTab === 'soundcloud' ? 'soundcloud' : 'youtube']} or paste a link…`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pt-12 sm:p-6 sm:pt-12 lg:p-10">
      <button
        type="button"
        tabIndex={-1}
        aria-label={`Close ${labels.add}`}
        className="fixed inset-0 cursor-default bg-black/50 backdrop-blur-xs"
        onPointerDown={() => {
          backdropPressRef.current = true;
        }}
        onClick={() => {
          if (backdropPressRef.current) dismiss();
          backdropPressRef.current = false;
        }}
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={labels.add}
        tabIndex={-1}
        onPointerUp={() => {
          backdropPressRef.current = false;
        }}
        className="desktop-settings-modal border-theme bg-theme text-theme relative flex size-full min-h-0 min-w-0 overflow-hidden rounded-2xl border shadow-2xl outline-none"
      >
        <nav
          aria-label="Add sources"
          className="border-theme bg-theme-surface flex w-56 shrink-0 flex-col border-r sm:w-60"
        >
          <div className="min-h-0 flex-1 overflow-y-auto px-2.5 py-3">
            <div className="flex flex-col gap-5">
              <div className="flex flex-col gap-0.5">
                <h3 className={sectionLabel}>Sources</h3>
                {available.includes('youtube') && (
                  <SourceNavButton
                    active={activeTab === 'youtube'}
                    label="YouTube"
                    count={enabled.includes('youtube') ? ytCount : null}
                    busy={searchingProvider === 'youtube'}
                    off={disabled.includes('youtube')}
                    onClick={() => setActiveTab('youtube')}
                  >
                    <PlayIcon className="size-4 shrink-0 fill-current" />
                  </SourceNavButton>
                )}

                {available.includes('soundcloud') && (
                  <SourceNavButton
                    active={activeTab === 'soundcloud'}
                    label="SoundCloud"
                    count={enabled.includes('soundcloud') ? scCount : null}
                    busy={searchingProvider === 'soundcloud'}
                    off={disabled.includes('soundcloud')}
                    onClick={() => setActiveTab('soundcloud')}
                  >
                    <LibraryIcon name="music" className="size-4 shrink-0" />
                  </SourceNavButton>
                )}
              </div>

              <div className="flex flex-col gap-0.5">
                <h3 className={sectionLabel}>Tools</h3>
                <SourceNavButton
                  active={activeTab === 'link'}
                  label={linkLabel}
                  onClick={() => setActiveTab('link')}
                >
                  <LibraryIcon name="link" className="size-4 shrink-0" />
                </SourceNavButton>
                <SourceNavButton
                  active={activeTab === 'ai'}
                  label="Fill with AI"
                  onClick={() => setActiveTab('ai')}
                >
                  <SparklesIcon className="size-4 shrink-0" />
                </SourceNavButton>
              </div>
            </div>
          </div>

          <div className="border-theme shrink-0 border-t p-3">
            <div className="flex items-center gap-2.5">
              <span className="bg-theme-hover inline-flex size-7 shrink-0 items-center justify-center rounded-lg">
                <LibraryIcon
                  name={room.roomType === 'WATCH' ? 'watch' : 'music'}
                  className={classNames('size-4', roomToneText(room.roomType))}
                />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-theme text-ui truncate font-medium">
                  {room.name}
                </p>
                <p className="text-theme-subtle text-caption truncate">
                  {addedIds.size > 0
                    ? `${addedIds.size} added this session`
                    : `Queueing ${labels.items}`}
                </p>
              </div>
            </div>
          </div>
        </nav>

        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <header className="border-theme flex h-12 shrink-0 items-center gap-3 border-b pr-2.5 pl-5">
            <nav aria-label="Add breadcrumb" className="min-w-0">
              <ol className="m-0 flex min-w-0 list-none items-center gap-2 p-0 text-sm">
                <li className="text-theme-muted shrink-0 font-medium">
                  {labels.add}
                </li>
                <li aria-hidden="true" className="text-theme-subtle shrink-0">
                  /
                </li>
                <li
                  aria-current="page"
                  className="text-theme flex min-w-0 items-center gap-1.5 font-medium"
                >
                  <span className="truncate">
                    {activeTab === 'link'
                      ? linkLabel
                      : tabBreadcrumbLabel(activeTab)}
                  </span>
                </li>
              </ol>
            </nav>

            <div className="ml-auto flex shrink-0 items-center gap-2">
              {addedIds.size > 0 && (
                <span className="dark:text-secondary bg-secondary/15 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium text-cyan-800">
                  <CheckIcon className="size-3" />
                  {addedIds.size} added
                </span>
              )}
              <button
                type="button"
                onClick={dismiss}
                aria-label={`Close ${labels.add}`}
                title="Close (Esc)"
                className={classNames(toolButton, toolIdle)}
              >
                <CloseIcon className="size-4" />
              </button>
            </div>
          </header>

          {showSearchBar && (
            <div className="border-theme bg-theme-surface/50 shrink-0 border-b px-6 py-3">
              <form
                className="mx-auto flex w-full max-w-3xl items-center gap-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  handleManualSearch();
                }}
              >
                <div className="relative flex min-w-0 flex-1 items-center">
                  <SearchIcon className="text-theme-muted pointer-events-none absolute left-2.5 size-3.5" />
                  <input
                    ref={inputRef}
                    id={desktopAddFieldId}
                    type="text"
                    aria-label={placeholder}
                    placeholder={placeholder}
                    value={query}
                    onInput={(event) => setQuery(event.currentTarget.value)}
                    className={classNames(textField, 'h-8 pr-8 pl-8')}
                  />
                  {query && (
                    <button
                      type="button"
                      aria-label="Clear search"
                      onClick={() => {
                        setQuery('');
                        inputRef.current?.focus();
                      }}
                      className={classNames(
                        'text-theme-subtle hover:text-theme absolute right-1.5 inline-flex size-5 items-center justify-center rounded',
                        focusRing,
                      )}
                    >
                      <CloseIcon className="size-3" />
                    </button>
                  )}
                </div>
                <PushButton
                  type="submit"
                  variant="primary"
                  disabled={!trimmed || isBusy}
                  className="h-8 px-3.5"
                >
                  {isBusy && (
                    <span className="size-3.5 animate-spin rounded-full border-2 border-current/30 border-t-current" />
                  )}
                  {isBusy ? 'Searching…' : 'Search'}
                </PushButton>
              </form>
              {activeTab === 'soundcloud' && (
                <p className="text-theme-subtle text-caption mx-auto mt-1.5 w-full max-w-3xl">
                  Some SoundCloud searches may return empty results due to
                  rights or copyright restrictions.
                </p>
              )}
            </div>
          )}

          <div
            ref={contentScrollRef}
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pt-5 pb-10"
          >
            <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
              {activeError && (
                <div
                  role="alert"
                  className="border-error/30 bg-error/8 text-error flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs"
                >
                  <AlertCircleIcon className="mt-0.5 size-4 shrink-0" />
                  <div className="min-w-0 flex-1 leading-relaxed">
                    <span>{activeError}</span>
                    {needsPlaylistAuth &&
                      providerPlaylistLink &&
                      playlistSource &&
                      authChannel && (
                        <a
                          className="ml-2 font-medium underline underline-offset-2"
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
                                ) {
                                  return;
                                }
                                controller.abort();
                                runLinkLookup(trimmed, `web-${authChannel}`);
                              },
                              { signal: controller.signal },
                            );
                          }}
                        >
                          Authenticate…
                        </a>
                      )}
                    {needsAdmin && (
                      <button
                        type="button"
                        onClick={onOpenAdminLogin}
                        className={classNames(
                          'ml-2 rounded font-medium underline underline-offset-2',
                          focusRing,
                        )}
                      >
                        Log In as Admin…
                      </button>
                    )}
                    {linkDisabledProvider && (
                      <button
                        type="button"
                        onClick={onOpenRoomSettings}
                        className={classNames(
                          'ml-2 rounded font-medium underline underline-offset-2',
                          focusRing,
                        )}
                      >
                        Open Room Settings…
                      </button>
                    )}
                  </div>
                </div>
              )}

              {!hasSources && !isDisabledProviderTab && (
                <FormSection
                  title="No sources enabled"
                  description="Enable a source in Room Settings to search or import items."
                >
                  <PushButton onClick={onOpenRoomSettings}>
                    Open Room Settings…
                  </PushButton>
                </FormSection>
              )}
              {hasSources && activeTab === 'ai' && (
                <FillWithAISection
                  roomType={room.roomType}
                  canGenerate={canGenerate}
                  needsAdminLogin={!hasGenerationPermission}
                  unavailableReason={generationUnavailableReason}
                  submitting={isGenerationSubmitting}
                  onOpenAdminLogin={onOpenAdminLogin}
                  onGenerate={(prompt) =>
                    generationFetcher.submit(
                      { intent: 'generatePlaylist', prompt },
                      {
                        action: actionUrl,
                        encType: 'application/json',
                        method: 'post',
                      },
                    )
                  }
                />
              )}

              {isDisabledProviderTab &&
                (activeTab === 'youtube' || activeTab === 'soundcloud') && (
                  <FormSection
                    title={`${providerNames[activeTab]} is off`}
                    description="Queue sources are controlled per room in Room Settings."
                  >
                    <FormRow
                      label={`Enable ${providerNames[activeTab]} for ${room.name}`}
                      description={`Turn on ${providerNames[activeTab]} in Room Settings to search and queue ${labels.items} from ${providerNames[activeTab]} here.`}
                    >
                      <PushButton
                        variant="primary"
                        onClick={onOpenRoomSettings}
                      >
                        Open Room Settings…
                      </PushButton>
                    </FormRow>
                  </FormSection>
                )}

              {hasSources && activeTab !== 'ai' && !isDisabledProviderTab && (
                <>
                  {linkSearching && (
                    <div
                      role="status"
                      className="text-theme-muted text-ui flex items-center justify-center gap-2 py-8"
                    >
                      <span className="border-theme border-t-primary size-4 animate-spin rounded-full border-2" />
                      Loading link preview…
                    </div>
                  )}

                  {previewItem &&
                    enabled.includes(previewItem.source) &&
                    !linkSearching && (
                      <LinkPreviewCard
                        item={previewItem}
                        added={addedIds.has(previewItem.id)}
                        isLoading={isAdding}
                        onAdd={() => addItem(previewItem)}
                      />
                    )}

                  {previewPlaylist &&
                    room.settings.playlistImport &&
                    previewPlaylist.items.every((item) =>
                      enabled.includes(item.source),
                    ) &&
                    !linkSearching && (
                      <PlaylistPreviewCard
                        playlist={previewPlaylist}
                        itemsLabel={labels.items}
                        isLoading={isAdding}
                        onAddPlaylist={addPlaylist}
                      />
                    )}

                  {activeTab === 'link' &&
                    !previewItem &&
                    !previewPlaylist &&
                    !linkSearching && (
                      <FormSection
                        title="Paste a link"
                        description={
                          room.settings.playlistImport
                            ? `Paste a ${labels.item} or playlist URL from an enabled source.`
                            : `Paste a single ${labels.item} URL from an enabled source. Playlist import is off.`
                        }
                      >
                        {enabled.includes('youtube') && (
                          <FormRow
                            label="YouTube"
                            description={
                              room.settings.playlistImport
                                ? 'Paste a youtube.com/watch, youtu.be, or youtube.com/playlist link.'
                                : 'Paste a youtube.com/watch or youtu.be link.'
                            }
                          >
                            <YouTubeIcon className="shrink-0" />
                          </FormRow>
                        )}
                        {enabled.includes('soundcloud') && (
                          <FormRow
                            label="SoundCloud"
                            description={
                              room.settings.playlistImport
                                ? 'Paste a soundcloud.com track or set/playlist link.'
                                : 'Paste a soundcloud.com track link.'
                            }
                          >
                            <SoundCloudIcon className="shrink-0" />
                          </FormRow>
                        )}
                      </FormSection>
                    )}

                  {activeProvider &&
                    !isLinkQuery &&
                    trimmed.length >= MINIMUM_SEARCH_QUERY_LENGTH && (
                      <ProviderResultsSection
                        provider={activeProvider}
                        query={trimmed}
                        bucket={buckets[activeProvider]}
                        searching={searchingProvider === activeProvider}
                        limit={visibleCount[activeProvider]}
                        addedIds={addedIds}
                        pendingId={pendingId}
                        disabled={isAdding}
                        onAdd={addItem}
                        onRetry={() =>
                          runSingleProviderSearch(activeProvider, trimmed)
                        }
                        onShowMore={() =>
                          setVisibleCount((prev) => ({
                            ...prev,
                            [activeProvider]: prev[activeProvider] + PAGE_SIZE,
                          }))
                        }
                      />
                    )}

                  {activeProvider &&
                    !isLinkQuery &&
                    trimmed.length < MINIMUM_SEARCH_QUERY_LENGTH && (
                      <EmptySearchHint
                        playlistImport={room.settings.playlistImport}
                        roomName={room.name}
                        provider={activeProvider}
                        itemsLabel={labels.items}
                        disabled={disabled}
                        onOpenRoomSettings={onOpenRoomSettings}
                        onSwitchTab={setActiveTab}
                      />
                    )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface SourceNavButtonProps {
  active: boolean;
  label: string;
  count?: number | null;
  busy?: boolean;
  off?: boolean;
  onClick: () => void;
  children: ComponentChildren;
}

function SourceNavButton({
  active,
  label,
  count = null,
  busy = false,
  off = false,
  onClick,
  children,
}: SourceNavButtonProps) {
  return (
    <button
      type="button"
      {...(active && { 'aria-current': 'page' })}
      onClick={onClick}
      className={classNames(
        sidebarRow,
        active && sidebarRowSelected,
        !active && 'text-theme-muted hover:text-theme',
        off && !active && 'opacity-70',
      )}
    >
      {children}
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {busy && (
        <span className="border-theme border-t-primary size-3 shrink-0 animate-spin rounded-full border-2" />
      )}
      {!busy && off && (
        <span className="border-theme text-theme-subtle text-2xs shrink-0 rounded border px-1.5 py-0.5">
          Off
        </span>
      )}
      {!busy && !off && count !== null && (
        <span className="text-theme-subtle text-caption shrink-0 tabular-nums">
          {count}
        </span>
      )}
    </button>
  );
}

interface ProviderResultsSectionProps {
  provider: SourceType;
  query: string;
  bucket: ProviderSearchBucket;
  searching: boolean;
  limit: number;
  addedIds: ReadonlySet<string>;
  pendingId: string | null;
  disabled: boolean;
  onAdd: (result: ProviderItem) => void;
  onRetry: () => void;
  onShowMore: () => void;
}

function ProviderResultsSection({
  provider,
  query,
  bucket,
  searching,
  limit,
  addedIds,
  pendingId,
  disabled,
  onAdd,
  onRetry,
  onShowMore,
}: ProviderResultsSectionProps) {
  const providerLabel = providerNames[provider];
  const stale = bucket.query !== query;
  const results = stale ? [] : bucket.results;
  const visibleResults = results.slice(0, limit);
  const remaining = results.length - visibleResults.length;

  return (
    <FormSection
      title={
        !stale && bucket.searched && !bucket.error
          ? `${providerLabel} (${results.length})`
          : providerLabel
      }
      {...(visibleResults.length > 0 && {
        footer:
          'Click + or double-click a row to add. Right-click for more options.',
      })}
    >
      {(searching || stale) && (
        <div
          role="status"
          className="text-theme-muted text-ui flex items-center gap-2.5 px-4 py-6"
        >
          <span className="border-theme border-t-primary size-4 animate-spin rounded-full border-2" />
          Searching {providerLabel}…
        </div>
      )}

      {!searching && !stale && bucket.error && (
        <div
          role="alert"
          className="text-error flex items-center justify-between gap-3 px-4 py-3.5 text-xs"
        >
          <span className="flex min-w-0 items-center gap-2">
            <AlertCircleIcon className="size-4 shrink-0" />
            <span>{bucket.error}</span>
          </span>
          <PushButton onClick={onRetry}>Retry</PushButton>
        </div>
      )}

      {!searching &&
        !stale &&
        !bucket.error &&
        bucket.searched &&
        results.length === 0 && (
          <p className="text-theme-muted text-ui px-4 py-6 text-center">
            No {providerLabel} results for “{query}”.
          </p>
        )}

      {!searching && !stale && visibleResults.length > 0 && (
        <>
          <ul className="divide-theme divide-y">
            {visibleResults.map((result) => (
              <ResultRow
                key={`${result.source}:${result.id}`}
                result={result}
                added={addedIds.has(result.id)}
                pending={pendingId === result.id}
                disabled={disabled}
                onAdd={() => onAdd(result)}
              />
            ))}
          </ul>
          {remaining > 0 && (
            <div className="flex justify-center px-4 py-2.5">
              <PushButton onClick={onShowMore}>
                Show More Results ({remaining} remaining)
              </PushButton>
            </div>
          )}
        </>
      )}
    </FormSection>
  );
}

interface EmptySearchHintProps {
  roomName: string;
  provider: SourceType;
  itemsLabel: string;
  disabled: readonly SourceType[];
  playlistImport: boolean;
  onOpenRoomSettings: () => void;
  onSwitchTab: (tab: AddModalTab) => void;
}

function EmptySearchHint({
  playlistImport,
  roomName,
  provider,
  itemsLabel,
  disabled,
  onOpenRoomSettings,
  onSwitchTab,
}: EmptySearchHintProps) {
  return (
    <>
      <FormSection
        title={`Search ${providerNames[provider]}`}
        description={`Type at least ${MINIMUM_SEARCH_QUERY_LENGTH} characters above to search ${providerNames[provider]}, or paste a link directly.`}
      >
        <FormRow
          label={playlistImport ? 'Paste a link or playlist' : 'Paste a link'}
          description={
            playlistImport
              ? `Import a single ${itemsLabel.slice(0, -1)} or an entire playlist URL.`
              : `Import a single ${itemsLabel.slice(0, -1)} URL. Playlist import is off.`
          }
        >
          <PushButton onClick={() => onSwitchTab('link')}>
            Open Link Import
          </PushButton>
        </FormRow>
        <FormRow
          label="Fill queue with AI"
          description={`Describe a mood or theme and let Zoff pick matching ${itemsLabel}.`}
        >
          <PushButton onClick={() => onSwitchTab('ai')}>
            <SparklesIcon className="size-3.5" />
            <span>Fill with AI</span>
          </PushButton>
        </FormRow>
      </FormSection>

      {disabled.map((source) => (
        <FormSection key={source} title="More sources">
          <FormRow
            label={`${providerNames[source]} is turned off`}
            description={`Enable ${providerNames[source]} in ${roomName}’s Room Settings to search ${itemsLabel} here.`}
          >
            <PushButton onClick={onOpenRoomSettings}>
              Open Room Settings…
            </PushButton>
          </FormRow>
        </FormSection>
      ))}
    </>
  );
}

interface PlaylistPreviewCardProps {
  playlist: PlaylistPreview;
  itemsLabel: string;
  isLoading: boolean;
  onAddPlaylist: () => void;
}

function PlaylistPreviewCard({
  playlist,
  itemsLabel,
  isLoading,
  onAddPlaylist,
}: PlaylistPreviewCardProps) {
  return (
    <FormSection
      title={playlist.title ?? 'Playlist'}
      footer={
        <>
          {playlist.items.length} {itemsLabel} found
          {playlist.skippedEmbeddingCount > 0 &&
            ` · ${playlist.skippedEmbeddingCount} skipped (embedding disabled)`}
          {playlist.skippedMadeForKidsCount > 0 &&
            ` · ${playlist.skippedMadeForKidsCount} skipped (made for kids)`}
          {playlist.skippedRoomTypeCount > 0 &&
            ` · ${playlist.skippedRoomTypeCount} skipped (not music)`}
          {playlist.truncated && ' · Only the first 5,000 entries are checked'}
        </>
      }
    >
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <p className="text-theme text-ui font-medium">
          {playlist.items.length} {itemsLabel} ready to add
        </p>
        <PushButton
          variant="primary"
          disabled={isLoading || playlist.items.length === 0}
          onClick={onAddPlaylist}
        >
          {isLoading && (
            <span className="size-3.5 animate-spin rounded-full border-2 border-current/30 border-t-current" />
          )}
          {!isLoading && <PlusIcon className="size-3.5" />}
          Add All {playlist.items.length}
        </PushButton>
      </div>
      <ul className="divide-theme max-h-88 divide-y overflow-y-auto">
        {playlist.items.slice(0, 100).map((item) => (
          <li key={item.key} className="flex h-12 items-center gap-3 px-4">
            <PlaylistItemArtwork
              thumbnailUrl={item.thumbnailUrl}
              width={36}
              height={36}
              loading="lazy"
              className="border-theme size-9 shrink-0 rounded-md border object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="text-theme text-ui truncate">{item.title}</p>
              <p className="text-theme-muted text-caption truncate">
                {item.publisher}
              </p>
            </div>
            <ProviderMarkFor result={item} />
          </li>
        ))}
      </ul>
    </FormSection>
  );
}

interface LinkPreviewCardProps {
  item: ProviderItem;
  added: boolean;
  isLoading: boolean;
  onAdd: () => void;
}

function LinkPreviewCard({
  item,
  added,
  isLoading,
  onAdd,
}: LinkPreviewCardProps) {
  const seconds = item.duration ? parseISODuration(item.duration) : 0;
  const restriction = item.playbackRestriction
    ? playbackRestrictionMessages[item.playbackRestriction]
    : null;

  return (
    <FormSection title="Ready to add">
      <div className="flex items-center gap-3.5 px-4 py-3">
        <PlaylistItemArtwork
          thumbnailUrl={item.thumbnailUrl}
          width={112}
          height={64}
          className="border-theme h-16 w-28 shrink-0 rounded-md border object-cover"
        />
        <div className="min-w-0 flex-1">
          <p className="text-theme text-ui line-clamp-2 leading-snug font-medium">
            {item.title}
          </p>
          <p className="text-theme-muted text-caption mt-1 truncate">
            {item.publisher}
            {seconds > 0 && ` · ${formatDuration(seconds)}`}
          </p>
          {restriction && (
            <p className="text-caption mt-1 text-orange-600 dark:text-orange-400">
              {restriction}
            </p>
          )}
        </div>
        <ProviderMarkFor result={item} />
      </div>
      <div className="flex justify-end px-4 py-2.5">
        <PushButton
          variant="primary"
          disabled={isLoading || added}
          onClick={onAdd}
        >
          {isLoading && (
            <span className="size-3.5 animate-spin rounded-full border-2 border-current/30 border-t-current" />
          )}
          {!isLoading && added && <CheckIcon className="size-3.5" />}
          {!isLoading && !added && <PlusIcon className="size-3.5" />}
          {isLoading ? 'Adding…' : added ? 'Added to Queue' : 'Add to Queue'}
        </PushButton>
      </div>
    </FormSection>
  );
}

interface ProviderMarkForProps {
  result: ProviderItem;
}

function ProviderMarkFor({ result }: ProviderMarkForProps) {
  const href = getProviderItemUrl(result.source, result.id, result.providerUrl);
  return (
    <ProviderAttributionMark
      className="shrink-0"
      provider={result.source}
      title={result.title}
      {...(href && { href })}
    />
  );
}

interface ResultRowProps {
  result: ProviderItem;
  added: boolean;
  pending: boolean;
  disabled: boolean;
  onAdd: () => void;
}

function ResultRow({
  result,
  added,
  pending,
  disabled,
  onAdd,
}: ResultRowProps) {
  const href = getProviderItemUrl(result.source, result.id, result.providerUrl);
  const seconds = result.duration ? parseISODuration(result.duration) : 0;
  const restriction = result.playbackRestriction
    ? playbackRestrictionMessages[result.playbackRestriction]
    : null;

  const openMenu = async (event: MouseEvent) => {
    event.preventDefault();
    const chosen = await popupMenu(
      [
        {
          id: 'add',
          label: added ? 'Added to Queue' : 'Add to Queue',
          enabled: !added && !disabled,
        },
        separator,
        ...(href
          ? [
              {
                id: 'open',
                label: `Open in ${providerNames[result.source]}`,
              },
              {
                id: 'copy',
                label: `Copy ${providerNames[result.source]} Link`,
              },
            ]
          : []),
      ],
      { x: event.clientX, y: event.clientY },
    );
    if (chosen === 'add') onAdd();
    if (chosen === 'open' && href) window.open(href, '_blank');
    if (chosen === 'copy' && href) {
      const [err] = await safeWrapAsync(navigator.clipboard.writeText(href));
      if (!err) showToast('Link copied', 'success');
    }
  };

  return (
    <li
      className="desktop-result-row group hover:bg-theme-hover flex h-14 items-center gap-3 px-4 transition-colors"
      onDblClick={onAdd}
      onContextMenu={(event) => void openMenu(event)}
    >
      <PlaylistItemArtwork
        thumbnailUrl={result.thumbnailUrl}
        width={40}
        height={40}
        loading="lazy"
        fetchPriority="low"
        className="border-theme size-10 shrink-0 rounded-md border object-cover"
      />
      <div className="min-w-0 flex-1">
        <p className="text-theme text-ui truncate leading-tight">
          {result.title}
        </p>
        <p className="text-theme-muted text-caption mt-0.5 truncate">
          {result.publisher}
          {seconds > 0 && (
            <span className="text-theme-subtle tabular-nums">
              {' · '}
              {formatDuration(seconds)}
            </span>
          )}
          {restriction && (
            <span
              title={restriction}
              className="ml-1.5 text-orange-600 dark:text-orange-400"
            >
              · Restricted
            </span>
          )}
        </p>
      </div>
      <button
        type="button"
        onClick={onAdd}
        disabled={disabled || added}
        aria-label={added ? `${result.title} added` : `Add ${result.title}`}
        title={added ? 'Added to queue' : 'Add to queue'}
        className={classNames(
          'inline-flex size-7 shrink-0 items-center justify-center rounded-md transition-colors disabled:pointer-events-none',
          focusRing,
          added && 'dark:text-secondary text-cyan-800',
          !added &&
            'border-theme bg-theme-elevated text-theme hover:border-primary hover:bg-primary hover:text-on-primary border shadow-xs disabled:opacity-40',
        )}
      >
        {pending && (
          <span className="size-3.5 animate-spin rounded-full border-2 border-current/30 border-t-current" />
        )}
        {!pending && added && <CheckIcon className="size-4" />}
        {!pending && !added && <PlusIcon className="size-3.5" />}
      </button>
    </li>
  );
}

interface FillWithAISectionProps {
  roomType: 'MUSIC' | 'WATCH';
  canGenerate: boolean;
  needsAdminLogin: boolean;
  unavailableReason: string;
  submitting: boolean;
  onOpenAdminLogin: () => void;
  onGenerate: (prompt: string) => void;
}

function FillWithAISection({
  roomType,
  canGenerate,
  needsAdminLogin,
  unavailableReason,
  submitting,
  onOpenAdminLogin,
  onGenerate,
}: FillWithAISectionProps) {
  const [prompt, setPrompt] = useState('');
  const trimmed = prompt.trim();

  if (!canGenerate) {
    return (
      <FormSection
        title="Fill with AI"
        description={`Describe a vibe and Zoff builds a queue of matching ${roomType === 'WATCH' ? 'videos' : 'songs'}.`}
      >
        <FormRow label="Build a queue with AI" description={unavailableReason}>
          {needsAdminLogin && (
            <PushButton variant="primary" onClick={onOpenAdminLogin}>
              Log In as Admin…
            </PushButton>
          )}
        </FormRow>
      </FormSection>
    );
  }

  return (
    <FormSection
      title="Fill with AI"
      description={`Describe a mood, genre, or theme. Zoff picks matching ${roomType === 'WATCH' ? 'videos' : 'songs'} and queues them for everyone.`}
    >
      <form
        className="flex items-center gap-2 px-4 py-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (trimmed && !submitting) onGenerate(trimmed);
        }}
      >
        <span
          aria-hidden="true"
          className="dark:text-primary-light flex size-8 shrink-0 items-center justify-center rounded-lg bg-pink-500/15 text-pink-700"
        >
          <SparklesIcon className="size-4" />
        </span>
        <input
          aria-label="Describe what to add"
          disabled={submitting}
          maxLength={generatedPlaylistPromptMaxLength}
          value={prompt}
          onInput={(event) => setPrompt(event.currentTarget.value)}
          placeholder={aiSuggestions[roomType][0]}
          className={classNames(textField, 'h-8')}
        />
        <PushButton
          type="submit"
          variant="primary"
          disabled={!trimmed || submitting}
          className="h-8 px-3.5"
        >
          {submitting && (
            <span className="size-3.5 animate-spin rounded-full border-2 border-current/30 border-t-current" />
          )}
          {submitting ? 'Generating…' : 'Generate'}
        </PushButton>
      </form>
      <div className="flex flex-wrap items-center gap-1.5 px-4 py-3">
        <span className="text-theme-subtle text-caption mr-1">Try</span>
        {aiSuggestions[roomType].map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            disabled={submitting}
            onClick={() => setPrompt(suggestion)}
            className={classNames(
              'border-theme text-theme-muted hover:text-theme hover:bg-theme-hover text-caption rounded-full border px-2.5 py-1 transition-colors',
              focusRing,
            )}
          >
            {suggestion}
          </button>
        ))}
      </div>
    </FormSection>
  );
}
