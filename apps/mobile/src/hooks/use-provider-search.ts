import { type ApiClient, playlistAuthorizationUrl } from '@vibes/api';
import {
  limitGeneratedPlaylistPrompt,
  type ProviderItem,
  type ProviderPlaylist,
  type RoomV2,
  type SourceType,
} from '@vibes/models';
import {
  parseISODuration,
  parseProviderPlaylistLink,
  safeWrapAsync,
} from '@vibes/shared';
import type { RequestResult } from '@vibes/shared/requests';
import { useRequest, useRequestSignal } from '@vibes/shared/use-request';
import { getRoomLabels } from '@vibes/ui/shared';
import {
  CryptoDigestAlgorithm,
  digestStringAsync,
  randomUUID,
} from 'expo-crypto';
import { openAuthSessionAsync } from 'expo-web-browser';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard } from 'react-native';
import { useToast } from '@/components/toast';
import { apiUrl } from '@/lib/api';
import { mobileProviders } from '@/lib/mobile-content';
import { useRoomSession } from '@/providers/app-provider';
import { loadSearch } from '@/requests/load-search';
import {
  addPlaylistItem,
  generatePlaylist,
  queuePlaylist,
} from '@/requests/playlist';

export interface ProviderSearchOptions {
  room: RoomV2 | null;
  generationUnavailableReason: string;
  onClose: () => void;
  onUpdated: () => Promise<void>;
  controller?: ApiClient;
}

interface ProviderSearchActions {
  authenticate: () => Promise<void>;
  add: (result: ProviderItem) => Promise<void>;
  addPlaylist: () => Promise<void>;
  search: () => Promise<void>;
  setProvider: (provider: SourceType) => void;
  toggleAIMode: () => void;
  updateQuery: (query: string) => void;
}

interface ProviderSearchState {
  authenticationRequired: boolean;
  enabledProviders: SourceType[];
  error: string;
  isAIMode: boolean;
  loading: boolean;
  writing: boolean;
  playlist: ProviderPlaylist | null;
  provider: SourceType;
  query: string;
  results: ProviderItem[];
}

function queueItem(item: ProviderItem) {
  return {
    sourceType: item.source,
    sourceId: item.id,
    providerUrl: item.providerUrl,
    title: item.title,
    publisher: item.publisher,
    thumbnailUrl: item.thumbnailUrl,
    duration: item.durationSeconds ?? parseISODuration(item.duration),
  };
}

export function useProviderSearch({
  room,
  generationUnavailableReason,
  onClose,
  onUpdated,
  controller,
}: ProviderSearchOptions): readonly [
  ProviderSearchState,
  ProviderSearchActions,
] {
  const { showToast } = useToast();
  const roomType = room?.roomType ?? 'MUSIC';
  const playlistImportAllowed = room?.settings.playlistImport;
  const canGenerate = !generationUnavailableReason;
  const labels = getRoomLabels(roomType);
  const { providers } = useRoomSession();
  const [preferredProvider, setProvider] = useState<SourceType>('youtube');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<ProviderItem[]>([]);
  const [playlist, setPlaylist] = useState<ProviderPlaylist | null>(null);
  const [authenticationRequired, setAuthenticationRequired] = useState(false);
  const authAttempt = useRef('');
  const [reading, setReading] = useState(false);
  const [writing, setWriting] = useState(false);
  const loading = reading || writing;
  const [error, setError] = useState('');
  const [isAIMode, setIsAIMode] = useState(false);
  const targetRoomId = room?.id ?? '';
  const target = useMemo(
    () => ({ id: targetRoomId, controller }),
    [targetRoomId, controller],
  );
  const [cancelRead, readSearch] = useRequest(loadSearch, target);
  const [, startWrite] = useRequestSignal(target);
  const pendingWrite = useRef(false);
  const previous = useRef(target);
  useEffect(() => {
    if (previous.current !== target) {
      previous.current = target;
      pendingWrite.current = false;
      setWriting(false);
      setReading(false);
      setAuthenticationRequired(false);
      setPlaylist(null);
      setResults([]);
      setError('');
    }
    return () => {
      authAttempt.current = '';
    };
  }, [target]);
  const enabledProviders = mobileProviders.filter(
    (source) =>
      providers.includes(source) &&
      room?.settings.enabledSources.includes(source) &&
      (roomType !== 'WATCH' || source === 'youtube'),
  );

  const provider = enabledProviders.includes(preferredProvider)
    ? preferredProvider
    : (enabledProviders[0] ?? 'youtube');

  async function write(
    send: (signal: AbortSignal) => Promise<RequestResult<number | boolean>>,
  ) {
    if (reading || pendingWrite.current) return;
    pendingWrite.current = true;
    setWriting(true);
    const signal = startWrite();
    const result = await send(signal);
    if (signal.aborted) return;
    if (result.error) {
      setError(result.error);
    } else {
      if (typeof result.data === 'number') {
        showToast(
          `Queued ${result.data} ${labels.items}. They will appear as the playlist is imported.`,
        );
      } else await onUpdated();
      if (signal.aborted) return;
      setQuery('');
      setError('');
      onClose();
    }
    pendingWrite.current = false;
    setWriting(false);
  }

  function clearSearch() {
    cancelRead();
    setReading(false);
    authAttempt.current = '';
    setAuthenticationRequired(false);
    setPlaylist(null);
    setResults([]);
    setError('');
  }
  const updateQuery = (nextQuery: string) => {
    clearSearch();
    setQuery(isAIMode ? limitGeneratedPlaylistPrompt(nextQuery) : nextQuery);
  };

  const toggleAIMode = () => {
    if (!isAIMode && !canGenerate) {
      showToast(generationUnavailableReason);

      return;
    }

    clearSearch();
    if (!isAIMode) setQuery(limitGeneratedPlaylistPrompt);
    setIsAIMode(!isAIMode);
  };

  const generate = async () => {
    if (!targetRoomId) {
      setError('Join a room before generating a playlist.');

      return;
    }

    if (!canGenerate) {
      setError(generationUnavailableReason);

      return;
    }

    const prompt = query.trim();

    if (!prompt) {
      setError('Describe the playlist you want.');

      return;
    }

    await write((signal) => generatePlaylist(target, prompt, signal));
  };

  const search = async (playlistAuthorization = '') => {
    if (pendingWrite.current) return;
    if (isAIMode) {
      await generate();

      return;
    }

    const trimmedQuery = query.trim();

    if (!room || enabledProviders.length === 0) {
      setError('This room has no enabled providers.');

      return;
    }

    setError('');
    setPlaylist(null);
    setReading(true);
    Keyboard.dismiss();

    const result = await readSearch({
      room,
      provider,
      query: trimmedQuery,
      playlistAuthorization,
      controller,
      providers,
    });
    if (!result) return;
    setReading(false);

    if (!result.data) {
      setError(result.error || `Could not search for ${labels.items}.`);

      return;
    }

    setAuthenticationRequired(Boolean(result.data.authenticationRequired));
    authAttempt.current = '';
    setProvider(result.data.provider);
    setPlaylist(result.data.playlist);
    setResults(result.data.results);
  };

  const authenticate = async () => {
    const link = parseProviderPlaylistLink(query);
    const source = link?.sourceId ?? link?.providerUrl;
    if (!link || !source || loading) return;
    const verifier = randomUUID();
    authAttempt.current = verifier;
    setReading(true);
    const [authError, result] = await safeWrapAsync(
      (async () => {
        const challenge = await digestStringAsync(
          CryptoDigestAlgorithm.SHA256,
          verifier,
        );
        return openAuthSessionAsync(
          playlistAuthorizationUrl(
            link.provider,
            source,
            { challenge },
            `${apiUrl.replace(/\/$/, '')}/api/v1`,
          ),
          'zoff://playlist-import',
        );
      })(),
    );
    if (authAttempt.current !== verifier) return;
    setReading(false);
    authAttempt.current = '';
    if (authError) {
      setError('Could not open the provider sign-in page.');
      return;
    }
    if (result?.type !== 'success') return;
    const receipt = /^zoff:\/\/playlist-import#([a-zA-Z0-9_-]{24})$/.exec(
      result.url,
    )?.[1];
    if (!receipt) {
      setError('Playlist sign-in was cancelled.');
      return;
    }
    await search(`${receipt}.${verifier}`);
  };

  const add = async (result: ProviderItem) => {
    if (!targetRoomId) {
      setError(`Join a room before adding ${labels.items}.`);

      return;
    }

    await write((signal) => addPlaylistItem(target, queueItem(result), signal));
  };

  const addPlaylist = async () => {
    if (!playlistImportAllowed) {
      setError('Playlist importing is disabled in this room.');

      return;
    }

    if (!targetRoomId) {
      setError('Join a room before adding a playlist.');

      return;
    }

    if (!playlist?.items.length) return;
    await write((signal) =>
      queuePlaylist(
        target,
        { playlistItems: playlist.items.map(queueItem) },
        signal,
      ),
    );
  };

  const selectProvider = (nextProvider: SourceType) => {
    if (writing || nextProvider === provider) return;
    clearSearch();
    setProvider(nextProvider);
  };

  return [
    {
      authenticationRequired,
      enabledProviders,
      error,
      isAIMode,
      loading,
      writing,
      playlist,
      provider,
      query,
      results,
    },
    {
      authenticate,
      add,
      addPlaylist,
      search,
      setProvider: selectProvider,
      toggleAIMode,
      updateQuery,
    },
  ];
}
