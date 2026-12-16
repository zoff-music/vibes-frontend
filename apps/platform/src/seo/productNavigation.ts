export const productNavigation = [
  {
    slug: 'listening',
    label: 'Listen in sync',
    caption:
      'Hear the same song at the same time, even when everyone is on a different device.',
  },
  {
    slug: 'queue',
    label: 'Build a music queue',
    caption:
      'Add tracks from YouTube and SoundCloud, import a playlist or let AI pick songs to match a mood.',
  },
  {
    slug: 'rooms',
    label: 'Set the room rules',
    caption:
      'Choose who can add tracks or skip them, switch playback modes or embed a room on your site.',
  },
  {
    slug: 'apps',
    label: 'Get Zoff on your devices',
    caption:
      'Use the desktop, mobile or TV app, or cast to a bigger screen and turn your phone into a remote.',
  },
];

export const watchNavigation = [
  {
    slug: 'watching',
    label: 'Watch YouTube together',
    caption:
      'Share one link to watch in sync. When the host pauses or jumps ahead, everyone follows.',
  },
  {
    slug: 'cinema',
    label: 'Host a YouTube watch party',
    caption:
      'Plan a movie night, put the room on a big screen and chat with friends as you watch.',
  },
  {
    slug: 'videos',
    label: 'Build a shared YouTube queue',
    caption:
      'Add YouTube videos to a shared queue and vote on what comes next without interrupting playback.',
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
