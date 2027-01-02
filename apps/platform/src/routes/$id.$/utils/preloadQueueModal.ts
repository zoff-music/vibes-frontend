import { preloadPlaylistCommands } from '@vibes/api';
export async function loadAddToQueueModal() {
  const [module] = await Promise.all([
    import('../../../components/queue/AddToQueueModal'),
    preloadPlaylistCommands(),
  ]);

  return {
    default: module.AddToQueueModal,
  };
}
