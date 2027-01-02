import { safeWrapAsync, showToast } from '@vibes/shared';
export async function copyText(text: string, message: string) {
  const [err] = await safeWrapAsync(navigator.clipboard.writeText(text));
  showToast(
    err ? 'Could not copy. Try again.' : message,
    err ? 'error' : 'success',
  );
}
