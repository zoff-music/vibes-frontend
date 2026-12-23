import type {
  DesktopLauncherCommand,
  DesktopLauncherItem,
  DesktopLauncherReply,
  DesktopLauncherRequest,
  ProviderItem,
  SourceType,
} from '@vibes/models';
import { providerSearchMinLength } from '@vibes/models/limits';
import {
  formatDuration,
  getProviderItemUrl,
  parseProviderItemLink,
  safeWrapAsync,
} from '@vibes/shared';
import {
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
// The API allows one search per second per provider. Leave some margin
// for requests taking different amounts of time to reach the server.
const SEARCH_INTERVAL_MS = 1100;
const REUSE_SEARCH_MS = 5000;
const MAX_RETRY_MS = 2000;

interface LauncherSearch {
  key: string;
  validUntil: number;
  result: Promise<DesktopLauncherReply>;
}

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
  const nextSearch = new Map<SourceType, number>();
  let latest: LauncherSearch | undefined;
  let mutating = false;

  function results(
    provider: SourceType,
    data: RoomActionData,
  ): DesktopLauncherReply {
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
  }

  const search = async (
    room: LauncherRoom,
    command: Extract<DesktopLauncherCommand, { action: 'search' }>,
    expiresAt: number,
  ): Promise<DesktopLauncherReply> => {
    const prompt = command.query.trim().replace(/\s+/g, ' ');
    if (prompt.length < providerSearchMinLength) {
      return {
        error: `Enter at least ${providerSearchMinLength} characters to search.`,
      };
    }
    const link = lookup(prompt);
    if (!link && /^https?:\/\//i.test(prompt)) return { error: INVALID_LINK };
    const provider = link?.provider ?? command.provider ?? room.sources[0];
    if (!provider || !room.sources.includes(provider))
      return unavailable(provider);
    // Text searches are case-insensitive. Provider URLs can contain
    // case-sensitive video IDs, so keep those exact.
    const key = JSON.stringify([
      provider,
      link ? prompt : prompt.toLowerCase(),
    ]);
    if (latest?.key === key && latest.validUntil > Date.now())
      return latest.result;

    // Spotlight may ask for the same text multiple times or let an older
    // query finish after another keystroke. Only the newest waiter should
    // spend the next search slot. All launchers share this player's fetcher.
    const run = async (): Promise<DesktopLauncherReply> => {
      let retried = false;
      const superseded = { room: room.name, items: [] };
      while (latest === request) {
        const delay = link ? 0 : (nextSearch.get(provider) ?? 0) - Date.now();
        if (Date.now() + Math.max(0, delay) >= expiresAt)
          return { error: TIMED_OUT };
        if (delay > 0)
          await new Promise((resolve) => setTimeout(resolve, delay));
        if (latest !== request) return superseded;
        const active = current();
        if (!active || active.id !== owner) return { error: CHANGED };
        if (!active.sources.includes(provider)) return unavailable(provider);
        if (Date.now() >= expiresAt) return { error: TIMED_OUT };
        if (!link) nextSearch.set(provider, Date.now() + SEARCH_INTERVAL_MS);
        const data = await submit(
          active,
          link ?? { intent: 'search', prompt, provider },
          'search',
        );
        const delayMs = data.retryAfterMs;
        if (!link && delayMs) {
          nextSearch.set(
            provider,
            Math.max(nextSearch.get(provider) ?? 0, Date.now() + delayMs),
          );
          if (
            !retried &&
            delayMs <= MAX_RETRY_MS &&
            Date.now() + delayMs < expiresAt
          ) {
            retried = true;
            continue;
          }
        }
        return latest === request ? results(provider, data) : superseded;
      }
      return superseded;
    };
    const request: LauncherSearch = {
      key,
      validUntil: expiresAt,
      result: Promise.resolve(latest?.result).then(run),
    };
    latest = request;
    const reply = await request.result;
    request.validUntil = 'items' in reply ? Date.now() + REUSE_SEARCH_MS : 0;
    return reply;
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
    if (selections.delete(value) && latest) latest.validUntil = 0;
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
    if (command.action === 'search') return search(room, command, expiresAt);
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
