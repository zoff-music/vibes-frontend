import type { ProductPage } from '../productPages';

export const page: ProductPage = {
  slug: 'queue',
  label: 'Shared music queue',
  title: 'Shared Music Queue for Parties and Friends | Zoff',
  description:
    'Take song requests by QR code or link. Friends add YouTube and SoundCloud tracks to a shared music queue and vote from their phones. Free, no app needed.',
  heading: 'Build a shared music queue.',
  introduction:
    'Let friends add songs to one collaborative playlist from their phones. Mix YouTube and SoundCloud tracks, then let the room vote on what plays next.',
  actionLabel: 'Start a shared queue',
  stepsHeading: 'How to take song requests and let guests vote',
  steps: [
    {
      title: 'Start the music',
      body: 'Create a Music room and choose Add song. Search for a track or paste a playlist link. For a playlist, review the tracks and confirm the import.',
      guide: { to: '#ai-playlists', label: 'Start with an AI playlist' },
    },
    {
      title: 'Take song requests',
      body: 'Share the room link or let guests scan its QR code. Keep “Admins only add” turned off so everyone can search for a song and put it in the queue.',
      guide: {
        to: '#party-requests',
        label: 'Set up a party with one speaker',
      },
    },
    {
      title: 'Vote for the next song',
      body: 'Upvote the track you want to hear next. It moves up the queue while the current song keeps playing. A skip vote asks to end the current song early.',
      guide: { to: '/discovery/rooms', label: 'Choose who can add or skip' },
    },
  ],
  questions: [
    {
      title: 'Can guests add songs without connecting to my speaker?',
      body: 'Yes. Connect one computer or phone to your speaker and play the room there. Guests open the room link on their own phones, mute their players and add requests. The speaker stays connected to the original device.',
      guide: {
        to: '/discovery/apps#tv-and-cast',
        label: 'Use a TV or Chromecast',
      },
    },
    {
      title: 'Can friends in different places hear the queue?',
      body: 'Yes. Send the same room link to friends who are away. They can play the queue in sync on their own devices and vote alongside everyone at the party.',
      guide: {
        to: '/discovery/listening',
        label: 'Listen to music together online',
      },
    },
    {
      title: 'Can I import a whole playlist?',
      body: 'Yes. Paste a YouTube or SoundCloud playlist link into search. If Playlist Import is disabled, a room admin can enable it. Unsupported or restricted items are skipped with a warning.',
    },
    {
      title: 'Do played songs stay in the queue?',
      body: 'That is up to the room. Remove Played takes finished songs out. Leave it off to keep them in rotation. Allow Duplicates is a separate setting.',
    },
    {
      title: 'Who can add or remove songs?',
      body: 'Everyone can add unless Admins Only Add is enabled. Room admins can remove items and set queue rules. These permissions apply only to that room.',
    },
    {
      title: 'Can I change an AI-generated playlist?',
      body: 'Always. It becomes an ordinary shared queue. Add your own songs, vote, or use the admin controls to remove suggestions. AI only gives you a starting point.',
    },
  ],
};
