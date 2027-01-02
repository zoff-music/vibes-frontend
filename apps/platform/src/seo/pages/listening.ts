import type { ProductPage } from '../productPages';

export const page: ProductPage = {
  slug: 'listening',
  label: 'Listen together',
  title: 'Listen to Music Together Online for Free | Zoff',
  description:
    'Listen together in sync with friends. Share one link, play songs from YouTube and SoundCloud, and chat in your browser. No app or Zoff account needed.',
  heading: 'Listen to music together online.',
  introduction:
    'Send friends a room link and listen together in sync, even from miles away. Everyone can add songs from YouTube and SoundCloud, vote and chat in their browser.',
  actionLabel: 'Start listening together',
  stepsHeading: 'How to share music with friends online',
  steps: [
    {
      title: 'Create a music room',
      body: 'Enter a room name or roll the dice for one. Select Start room to let the queue play automatically. For group pauses and rewinds, choose Host mode in Room settings first.',
      guide: {
        to: '/discovery/rooms#room-modes',
        label: 'Compare playback modes',
      },
    },
    {
      title: 'Add the first song',
      body: 'Choose Add song and paste a YouTube or SoundCloud link, or search by title and artist. To play a whole playlist, paste its link and confirm the tracks.',
      guide: { to: '/discovery/queue', label: 'Import a playlist' },
    },
    {
      title: 'Share the room link',
      body: 'Open Share Room and send the room link to your group chat. A friend who joins halfway through a song hears it from that point. Tap Play if the browser asks.',
      guide: {
        to: '/discovery/apps#mobile-apps',
        label: 'Get the iPhone or Android app',
      },
    },
  ],
  questions: [
    {
      title: 'How do we listen together long distance?',
      body: 'Open the same room on both devices and use headphones if you’re also on a call. Each device plays the song directly. You can adjust your own volume without changing what your friend hears.',
    },
    {
      title: 'Can we listen to SoundCloud together?',
      body: 'Yes. In a Music room, choose SoundCloud in Add song and paste a track or playlist link. If the source is off, ask a room admin to enable it. You can mix SoundCloud tracks and YouTube songs in the same queue.',
      guide: { to: '/discovery/queue', label: 'Build a shared music queue' },
    },
    {
      title: 'Can everyone add songs?',
      body: 'Yes, by default. For a listening party with a fixed set of songs, a room admin can turn on Admins only add. Guests can still vote on the next track.',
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
