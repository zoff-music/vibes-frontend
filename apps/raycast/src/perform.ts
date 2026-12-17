import { environment, showHUD, showToast, Toast } from '@raycast/api';
import { request } from './launcher';

export async function perform(args: ['add', string] | ['skip']) {
  const toast =
    environment.commandMode === 'view'
      ? await showToast({
          style: Toast.Style.Animated,
          title: 'Adding to queue…',
        })
      : null;
  const reply = await request(args);
  if ('message' in reply) {
    await toast?.hide();
    await showHUD(reply.message);
    return;
  }
  const message = 'error' in reply ? reply.error : 'Check the queue in Zoff.';
  if (!toast) return showHUD(message);
  toast.style = Toast.Style.Failure;
  toast.title = message;
}
