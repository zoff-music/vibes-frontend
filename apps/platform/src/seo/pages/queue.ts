import type { ProductPage } from '../productPages';

export const page: ProductPage = {
  slug: 'queue',
  label: 'Shared music queue',
  title: 'Shared Music Queue & Collaborative Playlists | Zoff',
  description:
    'Build a free shared music queue with friends. Add YouTube and SoundCloud tracks, import a playlist or start one with AI, then vote on what plays next.',
  heading: 'A shared music queue.',
  accent: 'Your taste. Their next favourite.',
  introduction:
    'Add songs from YouTube and SoundCloud to one queue. Everyone can vote, and the song with the most votes plays next.',
  actionLabel: 'Start a shared queue',
  steps: [
    {
      title: 'Import a playlist',
      body: 'Open Add song and paste a YouTube or SoundCloud playlist link. Review the tracks and confirm the import. You can mix both sources in one queue.',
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
