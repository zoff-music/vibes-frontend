import type { MetaFunction } from '@kasperrt/smolter/preact';
import { pageMetadata } from '../../seo/metadata';

export const meta: MetaFunction = ({ location }) => {
  const params = new URLSearchParams(location.search);
  const isFiltered =
    params.has('q') || params.has('from') || params.has('live');

  return [
    ...pageMetadata(
      '/rooms/explore',
      'Explore Public Music and Watch Rooms | Zoff',
      'Find a public room to listen to music or watch YouTube together. Join a live queue, vote on what plays next or start a room of your own.',
    ),
    ...(isFiltered ? [{ name: 'robots', content: 'noindex, follow' }] : []),
  ];
};
