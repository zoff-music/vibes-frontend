import type { MetaFunction } from '@kasperrt/smolter/preact';
import { pageMetadata } from '../../seo/metadata';

export const meta: MetaFunction = ({ location }) => {
  const watch = new URLSearchParams(location.search).get('type') === 'watch';

  if (watch) {
    return pageMetadata(
      '/rooms/create?type=watch',
      'Create a YouTube Watch Room | Zoff',
      'Start a free YouTube watch room. Choose who controls playback, invite friends with a link and vote on videos in a shared queue. No extension needed.',
    );
  }

  return pageMetadata(
    '/rooms/create',
    'Create a Shared Music Room | Zoff',
    'Create a free shared music room with synchronized playback, collaborative queues, song voting and host controls. Share a room link and listen together.',
  );
};
