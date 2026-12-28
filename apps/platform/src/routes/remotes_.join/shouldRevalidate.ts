import type { ShouldRevalidateFunctionArgs } from '@kasperrt/smolter/preact';
import { activityAction } from '../../constants/activities';

export function shouldRevalidate({
  currentUrl,
  defaultShouldRevalidate,
  formAction,
}: ShouldRevalidateFunctionArgs) {
  if (
    formAction &&
    new URL(formAction, currentUrl).pathname === activityAction
  ) {
    return false;
  }
  return defaultShouldRevalidate;
}
