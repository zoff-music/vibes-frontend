import type { ProductPage } from '../productPages';

export const page: ProductPage = {
  slug: 'rooms',
  label: 'Your room',
  title: 'Music Room Settings, Permissions and Playback Modes | Zoff',
  description:
    'Choose who can add songs or skip, compare Host and Server modes, and decide whether to list your room publicly or share it by link.',
  heading: 'Music room settings and permissions.',
  accent: 'Your people. Your rules.',
  introduction:
    'Let guests pick the next song, keep skips for admins or put one host in charge of playback. Try the settings in the demo to see what changes for a guest.',
  actionLabel: 'Create a music room',
  stepsHeading: 'How to manage access and playback',
  steps: [
    {
      title: 'Invite guests',
      body: 'Anyone with the room name or link can join and vote. Keep the room unlisted to leave it out of public results. Guests can still join without an admin password.',
      guide: { to: '/faq#public-unlisted', label: 'Public and unlisted rooms' },
    },
    {
      title: 'Set admin permissions',
      body: 'Set an admin password to protect the room rules. To take requests, let everyone add songs and reserve skips for admins.',
      guide: {
        to: '/discovery/queue#party-requests',
        label: 'Take requests at a party',
      },
    },
    {
      title: 'Choose who leads',
      body: 'A host can pause, seek and skip for everyone in Host mode. In Server mode, the queue advances on its own. Hosting and admin access are separate.',
      guide: { to: '#room-modes', label: 'Try both playback modes' },
    },
  ],
  questions: [
    {
      title: 'Public or unlisted?',
      body: 'Public rooms appear in Explore and can appear on the homepage. Listing a room requires an admin password. Unlisted rooms stay out of Explore, but anyone with their link or name can still join.',
    },
    {
      title: 'Can someone else help manage the room?',
      body: 'Share the admin password with them. They enter it in room settings. Admin access is separate from hosting playback or pairing a remote.',
    },
    {
      title: 'How does vote-to-skip work?',
      body: 'In Server Mode, enable Democratic Skip to make skipping a group decision. The room moves on when the vote threshold is reached. Admins Only Skip instead reserves skipping for admins.',
    },
    {
      title: 'Does each room have its own settings?',
      body: 'Yes. Providers, playback mode, queue rules and admin access belong to the room. Your display name, theme and Chat on/off preference belong to your device.',
    },
  ],
};
