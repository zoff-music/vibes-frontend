import type { ProductPage } from '../productPages';

export const page: ProductPage = {
  slug: 'listening',
  label: 'Listen together',
  title: 'Listen to Music Together Online | Zoff',
  description:
    'Listen to music together online for free. Add YouTube or SoundCloud tracks to a Zoff room and share one link with friends. No Zoff account needed.',
  heading: 'Listen to music together.',
  accent: 'Wherever everyone is.',
  introduction:
    'Share one link to listen to YouTube and SoundCloud tracks in sync with friends. Everyone hears the same part of the song on their own phone, computer or TV.',
  actionLabel: 'Start listening together',
  steps: [
    {
      title: 'Create a music room',
      body: 'Choose a name and leave Server mode on for a queue that plays automatically. Pick Host mode if you want one person to control playback.',
      guide: {
        to: '/discovery/rooms#room-modes',
        label: 'Compare playback modes',
      },
    },
    {
      title: 'Add the first song',
      body: 'Choose Add song. Search YouTube or SoundCloud, or paste a track link. You can also bring a playlist and let friends vote on the next track.',
      guide: { to: '/discovery/queue', label: 'Import a playlist' },
    },
    {
      title: 'Share the room link',
      body: 'Open Share Room and send the link. Friends join in a browser or the app, right where the song is playing. Tap Play if the browser asks.',
      guide: {
        to: '/discovery/apps#mobile-apps',
        label: 'Get the iPhone or Android app',
      },
    },
  ],
  questions: [
    {
      title: 'Can everyone add songs?',
      body: 'Yes, unless the room has Admins Only Add enabled. Search YouTube or SoundCloud, paste a link, and vote for the songs you want to hear next.',
    },
    {
      title: 'What if we’re in the same room?',
      body: 'Use one device for sound. Everyone else can add songs and vote, or pair a phone as a remote. Friends in different places can each play the room on their own device.',
      guide: {
        to: '/discovery/apps#remote',
        label: 'Pair a phone as a remote',
      },
    },
    {
      title: 'What happens when someone leaves?',
      body: 'In Server Mode, the room’s timeline keeps going. Host Mode follows one host instead. When that host leaves, another participant takes over.',
    },
    {
      title: 'Why can’t everyone play the same track?',
      body: 'YouTube and SoundCloud control availability. A track may be restricted by country or require a provider sign-in. Try another upload if someone cannot play it.',
    },
  ],
};
