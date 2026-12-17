import type {
  DesktopLauncherCommand,
  DesktopLauncherItem,
  DesktopLauncherReply,
  DesktopLauncherRequest,
  ProviderItem,
  SourceType,
} from '@vibes/models';
import {
  formatDuration,
  getProviderItemUrl,
  parseProviderItemLink,
  safeWrapAsync,
} from '@vibes/shared';
import {
  MINIMUM_SEARCH_QUERY_LENGTH,
  playbackRestrictionMessages,
  providerNames,
} from '../../../components/queue/useAddToQueue';
import type { RoomActionData, RoomActionRequest } from './actions/clientAction';
import { desktopPlaylistItem } from './desktopAddSearch';

type Submission = 'add' | 'search' | 'skip';

export interface LauncherRoom {
  id: string;
  name: string;
  sources: readonly SourceType[];
  canAdd: boolean;
  canSkip: boolean;
  hasItem: boolean;
  isSkipping: boolean;
  submit: (
    body: RoomActionRequest,
    action: Submission,
  ) => Promise<{ data?: unknown; error?: Error }>;
}

const CHANGED = 'The active room changed. Search again in the current room.';
const EXPIRED = 'This result has expired. Search again in the current room.';
const INVALID_LINK = 'Enter a YouTube video or SoundCloud track link.';
const TIMED_OUT = 'This launcher request timed out. Please try again.';
const RESULT_LIMIT = 20;
const HISTORY_LIMIT = 100;

function describe(id: string, item: ProviderItem): DesktopLauncherItem {
  const url = getProviderItemUrl(item.source, item.id, item.providerUrl);
  const { duration } = desktopPlaylistItem(item);
  return {
    id,
    title: item.title,
    publisher: item.publisher ?? 'Unknown',
    source: item.source,
    duration: duration ? formatDuration(duration) : '',
    ...(url && { url }),
    ...(item.playbackRestriction && {
      warning: playbackRestrictionMessages[item.playbackRestriction],
    }),
  };
}

async function submit(
  room: LauncherRoom,
  body: RoomActionRequest,
  action: Submission,
): Promise<RoomActionData> {
  const [error, result] = await safeWrapAsync(room.submit(body, action));
  // Smolter returns an untyped result from the room's typed fetcher.
  const data = result?.data as RoomActionData | undefined;
  if (error || result?.error || data?.intent !== body.intent) {
    return {
      intent: body.intent,
      error: 'Zoff could not complete that action. Check the room.',
    };
  }
  return data;
}

async function skip(room: LauncherRoom): Promise<DesktopLauncherReply> {
  if (!room.hasItem) return { error: 'There is nothing to skip.' };
  if (!room.canSkip)
    return { error: 'Skipping is turned off for you in this room.' };
  if (room.isSkipping) return { error: 'A skip is already in progress.' };
  const { error, skip } = await submit(room, { intent: 'skip' }, 'skip');
  if (error || !skip) return { error: error ?? 'Could not skip.' };
  if (skip.skipped) return { message: `Skipped in ${room.name}` };
  if (!skip.voted && !skip.alreadyVoted)
    return { error: 'The room did not accept your skip vote.' };
  const vote = skip.alreadyVoted
    ? 'Skip vote already counted'
    : 'Skip vote added';
  return { message: `${vote} (${skip.currentVotes}/${skip.requiredVotes})` };
}

function lookup(value: string): RoomActionRequest | null {
  if (!URL.canParse(value)) return null;
  const url = new URL(value);
  if (
    !['http:', 'https:'].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.port
  )
    return null;
  const link = parseProviderItemLink(value);
  if (
    !link ||
    (link.provider === 'soundcloud' && url.pathname.split('/')[2] === 'sets')
  )
    return null;
  return { intent: 'providerItem', ...link };
}

function unavailable(source: SourceType | undefined) {
  return {
    error: source
      ? `${providerNames[source]} is not enabled in this room.`
      : 'No search sources are enabled in this room.',
  };
}

/** Selection handles live only in this mounted player. A client cannot supply
 * arbitrary queue metadata or carry a selection across a room switch. */
export function createDesktopLauncher(current: () => LauncherRoom | null) {
  const owner = current()?.id;
  const selections = new Map<string, ProviderItem>();
  let mutating = false;

  const search = async (
    room: LauncherRoom,
    command: Extract<DesktopLauncherCommand, { action: 'search' }>,
  ): Promise<DesktopLauncherReply> => {
    const prompt = command.query.trim();
    if (prompt.length < MINIMUM_SEARCH_QUERY_LENGTH) {
      return {
        error: `Enter at least ${MINIMUM_SEARCH_QUERY_LENGTH} characters to search.`,
      };
    }
    const link = lookup(prompt);
    if (!link && /^https?:\/\//i.test(prompt)) return { error: INVALID_LINK };
    const provider = link?.provider ?? command.provider ?? room.sources[0];
    if (!provider || !room.sources.includes(provider))
      return unavailable(provider);
    const data = await submit(
      room,
      link ?? { intent: 'search', prompt, provider },
      'search',
    );
    if (data.error) return { error: data.error };
    const active = current();
    if (!active || active.id !== owner) return { error: CHANGED };
    if (!active.sources.includes(provider)) return unavailable(provider);
    const results = data.item ? [data.item] : (data.searchResults ?? []);
    const items = results
      .filter((item) => item.source === provider)
      .slice(0, RESULT_LIMIT)
      .map((item) => {
        const id = crypto.randomUUID();
        selections.set(id, item);
        return describe(id, item);
      });
    while (selections.size > HISTORY_LIMIT) {
      const oldest = selections.keys().next().value;
      if (!oldest) break;
      selections.delete(oldest);
    }
    return { room: active.name, items };
  };

  const add = async (
    room: LauncherRoom,
    value: string,
    expiresAt: number,
  ): Promise<DesktopLauncherReply> => {
    if (!room.canAdd)
      return {
        error: 'You cannot add to this room. Check permissions in Zoff.',
      };
    let item = selections.get(value);
    if (!item) {
      const link = lookup(value);
      if (!link?.provider)
        return {
          error: /^[a-f0-9-]{36}$/i.test(value) ? EXPIRED : INVALID_LINK,
        };
      if (!room.sources.includes(link.provider))
        return unavailable(link.provider);
      const data = await submit(room, link, 'add');
      if (data.error || !data.item || data.item.source !== link.provider) {
        return { error: data.error ?? 'Could not load that link.' };
      }
      item = data.item;
    }
    const active = current();
    if (!active || active.id !== owner) return { error: CHANGED };
    if (Date.now() >= expiresAt) return { error: TIMED_OUT };
    if (!active.canAdd) return { error: 'You cannot add to this room.' };
    if (!active.sources.includes(item.source)) return unavailable(item.source);
    const data = await submit(
      active,
      {
        intent: 'addPlaylistItem',
        playlistItem: desktopPlaylistItem(item),
      },
      'add',
    );
    if (data.error || !data.addPlaylistItem) {
      return { error: data.error ?? 'Could not add to the queue.' };
    }
    selections.delete(value);
    const { outcome } = data.addPlaylistItem;
    if (outcome === 'duplicate_voted')
      return { message: 'Already queued, vote added' };
    if (outcome === 'duplicate_already_voted')
      return { message: 'Already queued, vote already counted' };
    return { message: `Added ${item.title} to ${active.name}` };
  };

  return async ({
    roomId,
    expiresAt,
    command,
  }: DesktopLauncherRequest): Promise<DesktopLauncherReply> => {
    if (Date.now() >= expiresAt) return { error: TIMED_OUT };
    const room = current();
    if (room?.id !== roomId || roomId !== owner) return { error: CHANGED };
    if (command.action === 'status')
      return { room: room.name, sources: [...room.sources] };
    if (command.action === 'search') return search(room, command);
    if (command.action === 'item') {
      const item = selections.get(command.id);
      if (!item || !room.sources.includes(item.source))
        return { error: EXPIRED };
      return { room: room.name, items: [describe(command.id, item)] };
    }
    if (mutating) return { error: 'A launcher action is already in progress.' };
    mutating = true;
    const operation =
      command.action === 'skip'
        ? skip(room)
        : add(room, command.value, expiresAt);
    return operation.finally(() => {
      mutating = false;
    });
  };
}
