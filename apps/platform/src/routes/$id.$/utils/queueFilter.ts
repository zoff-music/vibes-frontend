import type { PlaylistItem } from '@vibes/models';

/**
 * Filters queued items case-insensitively across title, publisher, and adder.
 * Space-separated terms must all match (in any order).
 */
export function filterQueueItems(
  items: readonly PlaylistItem[],
  query: string,
): PlaylistItem[] {
  const tokens = query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter((token) => token.length > 0);
  if (tokens.length === 0) return [...items];

  return items.filter((item) => {
    const haystack =
      `${item.title} ${item.publisher ?? ''} ${item.addedBy ?? ''}`.toLowerCase();
    return tokens.every((token) => haystack.includes(token));
  });
}
