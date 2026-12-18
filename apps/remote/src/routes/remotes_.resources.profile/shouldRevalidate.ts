import type { ShouldRevalidateFunctionArgs } from '@kasperrt/smolter/preact';

export function shouldRevalidate({
  defaultShouldRevalidate,
  formMethod,
}: ShouldRevalidateFunctionArgs) {
  // Controller actions do not change the profile. Saving returns the updated name.
  return !formMethod && defaultShouldRevalidate;
}
