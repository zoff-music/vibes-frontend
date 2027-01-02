import type { ProductPage } from '../productPages';

export const page: ProductPage = {
  slug: 'videos',
  label: 'A shared video queue',
  title: 'Shared YouTube Queue | Add Videos and Vote Together | Zoff',
  description:
    'Build a shared YouTube queue with friends. Add a video or import a playlist, vote on what plays next and watch in sync in a free Zoff room.',
  heading: 'A shared YouTube queue.',
  accent: 'Everyone adds. The room votes.',
  introduction:
    'Collect everyone’s YouTube picks in one Watch room. Friends can add videos and vote on what to watch next while the current video keeps playing.',
  actionLabel: 'Start a shared video queue',
  stepsHeading: 'How to add videos to a shared queue',
  steps: [
    {
      title: 'Start with a playlist',
      body: 'Open Add video and paste a YouTube playlist link. Check the preview and confirm the import. To start with one video, paste its link or search by title.',
    },
    {
      title: 'Let friends add videos',
      body: 'Share the room link. With Admins only add turned off, a friend can put a live concert recording in the queue while your short film is playing.',
      guide: { to: '/discovery/watching', label: 'Watch YouTube in sync' },
    },
    {
      title: 'Vote on what plays next',
      body: 'Vote for the concert to move it up the queue. If it has the most votes when the film ends, it plays next. Skipping the current video is a separate control.',
      guide: { to: '/faq#vote-to-skip', label: 'How vote-to-skip works' },
    },
  ],
  questions: [
    {
      title: 'Why can’t I import a YouTube playlist?',
      body: 'Check that Playlist Import is enabled in Room Settings and that you can add videos. Try a public playlist link and review the preview. Unsupported items are skipped.',
    },
    {
      title: 'Can guests vote without adding videos?',
      body: 'Yes. An admin can turn on Admins only add. Guests can still vote for videos already in the queue.',
    },
    {
      title: 'Why is a video missing or unavailable?',
      body: 'Watch rooms require YouTube videos that allow embedded playback. Live streams, upcoming broadcasts and videos made for kids are excluded. Age and country restrictions can also affect individual viewers.',
    },
    {
      title: 'Can I keep a video in rotation?',
      body: 'Turn off Remove Played to keep videos in the queue after they finish. Allow Duplicates controls whether the same video can appear more than once.',
    },
  ],
};
