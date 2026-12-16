import type { PlaylistItem } from '@vibes/models';
import billie from '../../assets/product/_WkzhhO21s8.webp';
import highHopes from '../../assets/product/7jMlFXouPk8.webp';
import wishYouWereHere from '../../assets/product/84Tq-eAJIk4.webp';
import delilah from '../../assets/product/Cl6Rz1Uvi2M.webp';
import montana from '../../assets/product/QX5XKFn7Ngo.webp';
import awake from '../../assets/product/W8VdVY8diqs.webp';

// Local YouTube thumbnails are named by video ID. Demos never contact a player.
const videos = {
  delilah: {
    title: 'Delilah (pull me out of this)',
    publisher: 'Fred again..',
    duration: 252,
    thumbnailUrl: delilah,
  },
  billie: {
    title: 'Billie (Loving Arms)',
    publisher: 'Fred again..',
    duration: 228,
    thumbnailUrl: billie,
  },
  awake: {
    title: 'Awake',
    publisher: 'Tycho',
    duration: 284,
    thumbnailUrl: awake,
  },
  montana: {
    title: 'Montana',
    publisher: 'Tycho',
    duration: 330,
    thumbnailUrl: montana,
  },
  wish: {
    title: 'Wish You Were Here (PULSE)',
    publisher: 'Pink Floyd',
    duration: 369,
    thumbnailUrl: wishYouWereHere,
  },
  hopes: {
    title: 'High Hopes',
    publisher: 'Pink Floyd',
    duration: 469,
    thumbnailUrl: highHopes,
  },
};

function playlist(...keys: (keyof typeof videos)[]): PlaylistItem[] {
  return keys.map((key, index) => ({
    ...videos[key],
    id: `demo-${index + 1}`,
    sourceId: '',
    sourceType: 'youtube',
    addedBy: ['Mira', 'Alex', 'Lou', 'Alex'][index % 4],
    addedAt: `2026-09-18T12:00:0${index + 1}Z`,
    voteCount: 0,
  }));
}

export const queueDemoPlaylistItems = playlist(
  'delilah',
  'awake',
  'wish',
  'billie',
);
export const watchDemoPlaylistItems = playlist(
  'wish',
  'montana',
  'billie',
  'hopes',
);
export const openingVideos = { music: videos.montana, watch: videos.delilah };
export const importedVideos = playlist(
  'hopes',
  'montana',
  'billie',
  'wish',
  'awake',
  'delilah',
);
