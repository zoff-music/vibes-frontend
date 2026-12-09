import type { PlaylistItem } from '@vibes/models';
import { describe, expect, it } from 'vitest';
import { filterQueueItems } from './queueFilter';

const sampleItems: PlaylistItem[] = [
  {
    id: '1',
    sourceType: 'youtube',
    sourceId: 'yt1',
    title: 'Daft Punk - Get Lucky',
    publisher: 'Daft Punk',
    thumbnailUrl: '',
    duration: 248,
    addedAt: '2026-12-09T00:00:00Z',
    voteCount: 3,
    addedBy: 'Kasper',
  },
  {
    id: '2',
    sourceType: 'soundcloud',
    sourceId: 'sc1',
    title: 'Awake',
    publisher: 'Tycho',
    thumbnailUrl: '',
    duration: 283,
    addedAt: '2026-12-09T00:00:00Z',
    voteCount: 1,
    addedBy: 'Alex',
  },
  {
    id: '3',
    sourceType: 'youtube',
    sourceId: 'yt2',
    title: 'Midnight City',
    publisher: 'M83',
    thumbnailUrl: '',
    duration: 244,
    addedAt: '2026-12-09T00:00:00Z',
    voteCount: 0,
  },
];

describe('filterQueueItems', () => {
  it('returns all items when query is empty or whitespace', () => {
    expect(filterQueueItems(sampleItems, '')).toHaveLength(3);
    expect(filterQueueItems(sampleItems, '   ')).toHaveLength(3);
  });

  it('matches case-insensitively across title, publisher, and addedBy', () => {
    expect(filterQueueItems(sampleItems, 'TYCHO').map((i) => i.id)).toEqual([
      '2',
    ]);
    expect(filterQueueItems(sampleItems, 'kasper').map((i) => i.id)).toEqual([
      '1',
    ]);
    expect(filterQueueItems(sampleItems, 'midnight').map((i) => i.id)).toEqual([
      '3',
    ]);
  });

  it('matches multi-word queries in any order', () => {
    expect(
      filterQueueItems(sampleItems, 'lucky daft').map((i) => i.id),
    ).toEqual(['1']);
    expect(
      filterQueueItems(sampleItems, 'tycho awake').map((i) => i.id),
    ).toEqual(['2']);
  });

  it('returns an empty list when nothing matches', () => {
    expect(filterQueueItems(sampleItems, 'nonexistent')).toEqual([]);
  });
});
