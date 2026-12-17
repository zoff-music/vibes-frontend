import type {
  AddPlaylistItemRequest,
  ProviderItem,
  Providers,
  RoomType,
} from '@vibes/models';
import { parseISODuration, type SourceType } from '@vibes/shared';
import { orderedProviders } from '../../../components/queue/useAddToQueue';

export type AddModalTab = 'youtube' | 'soundcloud' | 'link' | 'ai';

export function desktopPlaylistItem(
  item: ProviderItem,
): AddPlaylistItemRequest {
  return {
    publisher: item.publisher ?? 'Unknown',
    duration: item.durationSeconds ?? parseISODuration(item.duration),
    sourceId: item.id,
    sourceType: item.source,
    thumbnailUrl: item.thumbnailUrl,
    title: item.title,
    ...(item.providerUrl && { providerUrl: item.providerUrl }),
  };
}

export interface ResolvedRoomProviders {
  readonly available: readonly SourceType[];
  readonly enabled: readonly SourceType[];
  readonly disabled: readonly SourceType[];
}

/**
 * Splits server-supported providers for a room into enabled vs disabled sources.
 * SoundCloud is strictly restricted to Music rooms.
 */
export function resolveRoomProviders(
  roomType: RoomType,
  serverProviders: Providers | undefined,
  enabledSources: readonly SourceType[] | undefined,
): ResolvedRoomProviders {
  const supported = new Set(
    (serverProviders ?? []).filter(
      (provider) => roomType === 'MUSIC' || provider === 'youtube',
    ),
  );
  const enabledSet = new Set(
    enabledSources ?? (roomType === 'MUSIC' ? orderedProviders : ['youtube']),
  );

  const available = orderedProviders.filter((provider) =>
    supported.has(provider),
  );
  const enabled = available.filter((provider) => enabledSet.has(provider));
  const disabled = available.filter((provider) => !enabledSet.has(provider));

  return { available, enabled, disabled };
}

/** Picks the initial Add modal tab: the room's first enabled source. */
export function defaultAddTab(
  enabledProviders: readonly SourceType[],
): AddModalTab {
  return enabledProviders[0] ?? 'link';
}

/** Returns the single active provider to search for the active tab, if any. */
export function searchProviderForTab(
  tab: AddModalTab,
  enabledProviders: readonly SourceType[],
): SourceType | null {
  if (tab === 'youtube' || tab === 'soundcloud') {
    return enabledProviders.includes(tab) ? tab : null;
  }
  return null;
}
