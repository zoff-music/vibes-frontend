export interface FaqQuestion {
  id: string;
  question: string;
  answer: string;
  guide?: { to: string; label: string };
}

export interface FaqTopic {
  id: string;
  title: string;
  summary: string;
  questions: FaqQuestion[];
}

export const faqTitle = 'Zoff FAQ | Music Rooms, Watch Parties and Devices';
export const faqDescription =
  'Learn how to join a Zoff room, import playlists, vote on songs and videos, host a YouTube watch party or pair a phone with your TV.';

export const faqTopics: FaqTopic[] = [
  {
    id: 'getting-started',
    title: 'Getting started',
    summary: 'What Zoff is, music and watch rooms, and how to bring people in.',
    questions: [
      {
        id: 'is-zoff-free',
        question: 'Is Zoff free?',
        answer:
          'Yes. Creating and joining rooms is free, and nobody needs an account. YouTube’s and SoundCloud’s own ads and availability rules still apply to what plays.',
      },
      {
        id: 'how-to-start',
        question: 'How do I start a room?',
        answer:
          'Choose Start a room on the homepage. Pick Music or Watch, enter a name, choose your settings and select Start room. Share the link so friends can join.',
        guide: { to: '/rooms/create', label: 'Create a room' },
      },
      {
        id: 'friends-need-app',
        question: 'Do my friends need the app or an account?',
        answer:
          'No. Anyone can open the room link in a browser. The iOS and Android apps are optional, and every kind of device joins the same room and queue.',
        guide: { to: '/discovery/apps', label: 'Apps and devices' },
      },
      {
        id: 'music-or-watch',
        question: 'Can we listen to music and watch videos on Zoff?',
        answer:
          'Yes. Music rooms support YouTube music videos and SoundCloud tracks. Watch rooms support YouTube videos only. A room keeps its type. Explore lists both kinds of public rooms.',
        guide: { to: '/rooms/create', label: 'Create a room' },
      },
      {
        id: 'join-late',
        question: 'What happens if I join late?',
        answer:
          'Your device picks up at the room’s current point in the song or video. If your browser asks, tap Play once to allow sound.',
        guide: {
          to: '/discovery/listening',
          label: 'Listen to music together online',
        },
      },
    ],
  },
  {
    id: 'queue',
    title: 'The shared queue',
    summary: 'Adding, voting and what plays next.',
    questions: [
      {
        id: 'share-music',
        question: 'How do I share music with friends online?',
        answer:
          'In a Music room, open Add song and search for a track or paste its link. Choose Share Room and send the room link to your friends. They can listen in sync, add their own picks and chat from a browser.',
        guide: {
          to: '/discovery/listening#how-it-works',
          label: 'Set up a listening room',
        },
      },
      {
        id: 'where-music-comes-from',
        question: 'Where do the songs and videos come from?',
        answer:
          'Music rooms play tracks from YouTube and SoundCloud. Watch rooms play YouTube videos only. Zoff uses the official players and does not host or copy the media.',
      },
      {
        id: 'how-voting-works',
        question: 'How does voting work?',
        answer:
          'Anyone in the room can vote for queued songs and videos. Votes move favourites up without interrupting what is playing, and the most voted item plays next for everyone.',
        guide: {
          to: '/discovery/videos',
          label: 'Build a shared YouTube queue',
        },
      },
      {
        id: 'import-playlist',
        question: 'Can I import a whole playlist?',
        answer:
          'If Playlist Import is enabled, paste a YouTube playlist link into search, check the preview and confirm. Music rooms also support SoundCloud playlists when SoundCloud is enabled. Zoff skips unsupported or restricted items.',
        guide: { to: '/discovery/queue', label: 'Import a music playlist' },
      },
      {
        id: 'ai-playlists',
        question: 'How do AI playlists work?',
        answer:
          'Describe a mood, genre or idea. Zoff suggests songs or videos, checks them with the provider and puts them in a shared queue. The usual room permissions apply.',
        guide: { to: '/discovery/queue#ai-playlists', label: 'AI playlists' },
      },
      {
        id: 'played-songs',
        question: 'Do played songs and videos stay in the queue?',
        answer:
          'That is up to the room. Remove Played takes finished items out; leave it off to keep them in rotation. Allow Duplicates is a separate setting.',
      },
      {
        id: 'track-unavailable',
        question: 'Why can’t everyone play the same song or video?',
        answer:
          'YouTube and SoundCloud decide availability. A song or video can be blocked in a country or need a provider sign-in. Try another upload if someone cannot play it.',
      },
    ],
  },
  {
    id: 'room-control',
    title: 'Room control',
    summary: 'Admins, permissions and playback modes.',
    questions: [
      {
        id: 'who-adds-skips',
        question: 'Can I control who adds or skips?',
        answer:
          'Yes. Set an admin password, then turn on Admins Only Add or Admins Only Skip. Friends can still join and vote on queued items without the password.',
        guide: { to: '/discovery/rooms', label: 'Room settings' },
      },
      {
        id: 'vote-to-skip',
        question: 'How does vote-to-skip work?',
        answer:
          'In Server Mode, Democratic Skip makes skipping a group decision: the room moves on once enough people vote to skip. Skip votes are separate from queue votes.',
        guide: { to: '/discovery/rooms', label: 'Room settings' },
      },
      {
        id: 'server-host-mode',
        question: 'What are Server Mode and Host Mode?',
        answer:
          'Server Mode keeps the queue playing on its own as people come and go. Host Mode follows one person’s player, so their play, pause and skip lead everyone.',
        guide: { to: '/discovery/rooms#room-modes', label: 'Room modes' },
      },
      {
        id: 'public-unlisted',
        question: 'Are rooms public?',
        answer:
          'Only if you choose. Public rooms appear in Explore and need an admin password. Unlisted rooms stay out of Explore, but anyone with the link or name can still join.',
      },
      {
        id: 'share-admin',
        question: 'Can someone else help manage the room?',
        answer:
          'Share the admin password with them and they enter it in room settings. Admin access is separate from hosting playback or pairing a remote.',
      },
    ],
  },
  {
    id: 'watch',
    title: 'Watching YouTube',
    summary: 'Watch parties and shared video queues.',
    questions: [
      {
        id: 'watch-free',
        question: 'Do we need an extension or YouTube Premium?',
        answer:
          'No. Videos play through YouTube’s official embedded player in the browser or app, with no extension and no shared screen.',
        guide: { to: '/discovery/watching', label: 'Watch YouTube together' },
      },
      {
        id: 'which-videos',
        question: 'Which videos can we add?',
        answer:
          'Most YouTube videos, including long ones. Live streams, upcoming broadcasts, made-for-kids videos and videos that disable embedding are excluded, and age or country limits still apply.',
        guide: {
          to: '/discovery/videos',
          label: 'YouTube playlist imports and restrictions',
        },
      },
      {
        id: 'netflix',
        question: 'Can we watch Netflix or other streaming services?',
        answer:
          'No. Watch rooms support YouTube only, not Netflix, Disney+, Prime Video or screen sharing.',
      },
      {
        id: 'chat',
        question: 'Can we chat while we watch or listen?',
        answer:
          'Yes. Every room has a chat that also shows adds, votes and skips. Anyone can turn chat off on their own device without affecting the room.',
        guide: { to: '/discovery/cinema', label: 'Watch parties' },
      },
    ],
  },
  {
    id: 'devices',
    title: 'Apps, TVs and remotes',
    summary: 'Where Zoff plays and how to control it.',
    questions: [
      {
        id: 'tv',
        question: 'Can we play a room on a TV?',
        answer:
          'Yes. Open Zoff on Android TV, Google TV or Samsung TV, or cast from a supported browser or app. Enter the room name on the TV and use your phone to add songs or videos.',
        guide: {
          to: '/discovery/apps#tv-and-cast',
          label: 'Set up a TV or Chromecast',
        },
      },
      {
        id: 'remote',
        question: 'How do I use my phone as a remote?',
        answer:
          'On the player, open Remote Control and enable it. Scan its code with your phone, or enter the pairing code. Your phone then plays, pauses, skips and seeks without starting a second audio stream.',
        guide: { to: '/discovery/apps#remote', label: 'Phone as a remote' },
      },
      {
        id: 'same-room',
        question: 'We are in the same room. Should everyone play it?',
        answer:
          'Use one device for sound. Everyone else can still add and vote from their phones, or pair a phone as the remote.',
        guide: {
          to: '/discovery/queue#party-requests',
          label: 'Take song requests by QR code',
        },
      },
      {
        id: 'keep-playing',
        question: 'Can a room keep playing while I browse Zoff?',
        answer:
          'Yes. Turn on Persistent player in your device settings and the room’s music or video keeps playing in a small player while you explore other pages.',
      },
      {
        id: 'background-playback',
        question:
          'Why does the music stop when I close the desktop or mobile app?',
        answer:
          'Zoff plays everything through YouTube’s and SoundCloud’s official players, and YouTube doesn’t allow its videos to keep playing in the background once the player is gone. To comply fully with YouTube’s rules, the desktop and mobile apps stop playback when you close them, so nothing ever plays behind your back. Keep the app open while you listen. On the desktop app, the floating player keeps a room playing on top of your other windows while you work.',
      },
      {
        id: 'embed',
        question: 'Can I put a room on my website?',
        answer:
          'Yes. On a computer, open room settings and choose Embed player. Pick the layout and controls, then paste the code into your site.',
        guide: { to: '/discovery/rooms#embeds', label: 'Website embeds' },
      },
    ],
  },
];
