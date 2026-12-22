import type { PlaylistItem } from '@vibes/models';
import { getProviderItemUrl } from '@vibes/shared';
import { ProviderAttributionMark } from '@vibes/ui/web';

interface Props {
  currentPlaylistItem: PlaylistItem | null;
}

export function EmbedSourceIcon({ currentPlaylistItem }: Props) {
  if (!currentPlaylistItem) return null;

  const providerUrl = getProviderItemUrl(
    currentPlaylistItem.sourceType,
    currentPlaylistItem.sourceId,
    currentPlaylistItem.providerUrl,
  );

  return (
    <ProviderAttributionMark
      provider={currentPlaylistItem.sourceType}
      title={currentPlaylistItem.title}
      {...(providerUrl && { href: providerUrl })}
    />
  );
}
