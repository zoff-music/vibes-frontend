import type { ShouldRevalidateFunctionArgs } from '@kasperrt/smolter/preact';
import { deviceSettingsHref } from './deviceSettings';

export function shouldRevalidate({
  currentUrl,
  nextUrl,
  formAction,
  formMethod,
  defaultShouldRevalidate,
}: ShouldRevalidateFunctionArgs) {
  if (currentUrl.pathname !== nextUrl.pathname) return defaultShouldRevalidate;
  if (
    formAction &&
    new URL(formAction, currentUrl).pathname === '/admin/resources/profiles'
  ) {
    return false;
  }
  // Keep the current table, filters and scroll position behind the dialog.
  if (
    !formMethod &&
    currentUrl.search !== nextUrl.search &&
    deviceSettingsHref(currentUrl, false) === deviceSettingsHref(nextUrl, false)
  ) {
    return false;
  }
  return defaultShouldRevalidate;
}
