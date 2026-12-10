import type { ProductPage } from '../productPages';

export const page: ProductPage = {
  slug: 'apps',
  label: 'Apps & devices',
  title: 'Download Zoff for macOS, Windows, Linux, iOS & Android',
  description:
    'Get Zoff for macOS, Windows, Linux, iOS and Android, or play on TV and in your browser. One shared queue across your devices. Free, no account needed.',
  heading: 'Zoff on every screen.',
  accent: 'Same room. Any device.',
  introduction:
    'One synced queue across macOS, Windows, Linux, iPhone, iPad, Android, Android TV, Samsung TV, Chromecast, and any browser.',
  actionLabel: 'Start a room',
  sections: [
    {
      title: 'Listen on your own device.',
      body: 'Desktop, iPhone, iPad, Android or a browser. Open the same room and listen together. Search, add and vote from whichever screen you have.',
    },
    {
      title: 'Fill the room, not every speaker.',
      body: 'Play on Zoff Desktop, Android TV, Samsung TV or Chromecast. Your friends can still add songs. Pair your phone as a remote when you want to control that specific player.',
    },
    {
      title: 'How do I pair a remote?',
      body: 'On the player, choose Enable Remote. Scan its QR code on your phone, or enter its Remote ID and pairing code. Play, pause, skip and seek now control that player, without starting a second audio stream.',
    },
    {
      title: 'How do I listen on TV?',
      body: 'Open Zoff on Android TV, Google TV, or Samsung Tizen TV and enter your room name, or choose a Chromecast with the Cast button in a supported browser or app. Use your phone to add songs and vote.',
    },
    {
      title: 'Do my friends need the same app?',
      body: 'No. Desktop, iOS, iPadOS, Android, TV, and browser sessions can all join the same room. Everyone gets the same queue. No account is required.',
    },
    {
      title: 'Does pairing give me admin access?',
      body: 'No. A remote controls its paired player. Room permissions still decide who may add songs or skip, and admin access still uses the room’s password.',
    },
  ],
};
