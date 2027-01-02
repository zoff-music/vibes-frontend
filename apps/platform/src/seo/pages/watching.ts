import type { ProductPage } from '../productPages';

export const page: ProductPage = {
  slug: 'watching',
  label: 'Watch together',
  title: 'Watch YouTube Together Online with Friends | Zoff',
  description:
    'Learn how to watch YouTube with friends in sync: create a Zoff room, share the link, add videos and start watching. Free, with no account or extension.',
  heading: 'Watch YouTube together.',
  accent: 'In sync, on every screen.',
  introduction:
    'Watch the same YouTube video in sync on separate screens. Send friends a room link to join the video and chat in their browser. No extension needed.',
  actionLabel: 'Start watching together',
  stepsHeading: 'How to watch YouTube with friends online',
  steps: [
    {
      title: 'Create a Watch room',
      body: 'Name the room. Pick Host mode to pause and seek for everyone, or leave Server mode on to play through the queue automatically.',
    },
    {
      title: 'Add a YouTube video',
      body: 'Choose Add video and search YouTube or paste a video link. Friends can add their own picks and vote on what plays next.',
      guide: { to: '/discovery/videos', label: 'Build a shared YouTube queue' },
    },
    {
      title: 'Invite friends by link',
      body: 'Open Share Room and send the link. Each friend joins at the current point in the video. Tap Play if the browser needs a click to start sound.',
      guide: { to: '/discovery/cinema', label: 'Host a YouTube watch party' },
    },
  ],
  questions: [
    {
      title: 'Can we watch together on phones and computers?',
      body: 'Yes. Open the same Watch room link in a supported mobile or desktop browser. Keep the room open while watching. Browser autoplay and background restrictions still apply, so returning to a backgrounded tab may require another tap to resume.',
    },
    {
      title: 'Who controls playback?',
      body: 'In Host mode, the host controls play, pause, seeking and skipping. In Server mode, the room advances through its queue automatically. Room permissions determine who can add videos and skip. Friends can also vote on queued videos.',
    },
    {
      title: 'Is watching together free?',
      body: 'Zoff is free and does not require an account or browser extension. Videos play through the official YouTube embed, not a shared copy of someone’s screen. YouTube’s ads, availability and playback restrictions still apply to each viewer.',
    },
    {
      title: 'Will every YouTube video work?',
      body: 'Provider rules still apply. A video must allow embedded playback and may be restricted by region or age. Watch is not a way around YouTube’s availability or player requirements.',
    },
    {
      title: 'Can I watch Netflix or other streaming services here?',
      body: 'No. Watch rooms support YouTube videos, not Netflix, Disney+, Prime Video or screen sharing. Music rooms separately support YouTube and SoundCloud for shared listening.',
    },
  ],
};
