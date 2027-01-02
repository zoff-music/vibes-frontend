import type { ShouldRevalidateFunctionArgs } from '@kasperrt/smolter/preact';
import { measurementAction } from '../constants/activities';

export function shouldRevalidate({
  formAction,
  currentUrl,
  defaultShouldRevalidate,
}: ShouldRevalidateFunctionArgs) {
  if (
    formAction &&
    new URL(formAction, currentUrl).pathname === measurementAction
  )
    return false;
  return defaultShouldRevalidate;
}
