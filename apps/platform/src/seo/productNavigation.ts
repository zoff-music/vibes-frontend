export const productNavigation = [
  {
    slug: 'listening',
    label: 'Listen together',
    caption: 'Sync playback across separate devices.',
  },
  {
    slug: 'queue',
    label: 'Shared music queue',
    caption: 'Add songs, vote or generate a playlist with AI.',
  },
  {
    slug: 'rooms',
    label: 'Rooms',
    caption: 'Playback, permissions and website embeds.',
  },
  {
    slug: 'apps',
    label: 'Apps & devices',
    caption: 'Desktop, mobile, iPad, TV, casting and remotes.',
  },
];

export const watchNavigation = [
  {
    slug: 'watching',
    label: 'Watch videos together',
    caption: 'Create a room, invite friends and watch in sync.',
  },
  {
    slug: 'cinema',
    label: 'YouTube watch parties',
    caption: 'Host a video night with friends and room chat.',
  },
  {
    slug: 'videos',
    label: 'Shared YouTube queue',
    caption: 'Add videos together and vote on what plays next.',
  },
];

/** Every guide, music and watch together, for site-wide guide lists. */
export const guideNavigation = [
  productNavigation[0],
  watchNavigation[0],
  productNavigation[1],
  watchNavigation[2],
  watchNavigation[1],
  productNavigation[2],
  productNavigation[3],
];
