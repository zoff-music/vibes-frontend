import type { ProductPage } from '../productPages';

export const page: ProductPage = {
  slug: 'cinema',
  label: 'Watch parties',
  title: 'YouTube Watch Party | Host a Video Night with Friends | Zoff',
  description:
    'Start a free watch party on Zoff. Bring friends, collect YouTube videos, chat and vote on what to watch next.',
  heading: 'Host a YouTube watch party.',
  accent: 'One queue. One chat. One night.',
  introduction:
    'Bring your friends to a free YouTube watch party with a shared queue, synchronized playback and chat. Plan a night of short films, documentaries or everyone’s favourite videos, whether you are together or miles apart.',
  actionLabel: 'Plan a watch night',
  stepsHeading: 'How to set up a group movie night',
  steps: [
    {
      title: 'Plan the lineup',
      body: 'Start a Watch room and add the first video. Leave room for friends to add picks or turn on Admins only add for a fixed programme.',
      guide: { to: '/discovery/videos', label: 'Set up the video queue' },
    },
    {
      title: 'Set up the big screen',
      body: 'On the main screen, open Share Room and choose Cinema mode. Guests can scan the room QR code to join and vote. Keep sound on one device.',
      guide: {
        to: '/discovery/apps#tv-and-cast',
        label: 'Set up a TV or Chromecast',
      },
    },
    {
      title: 'Bring in remote friends',
      body: 'Send the same room link to friends watching elsewhere. They follow along on their own screens and can chat beside the video. Use Host mode to pause together for breaks.',
      guide: {
        to: '/discovery/watching',
        label: 'Watch together on separate screens',
      },
    },
  ],
  questions: [
    {
      title: 'One screen or several?',
      body: 'For friends on a sofa, use Cinema mode on the main screen and add videos from your phone. For friends elsewhere, each person follows the room on their own device.',
    },
    {
      title: 'Which videos can we add?',
      body: 'Watch supports YouTube videos across categories, including longer videos. Live streams, upcoming broadcasts, made-for-kids videos and videos that disable embedding are excluded. Age and country restrictions may still affect playback.',
    },
  ],
};
