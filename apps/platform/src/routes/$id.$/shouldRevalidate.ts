import type { ShouldRevalidateFunctionArgs } from '@kasperrt/smolter/preact';

export function shouldRevalidate({
  actionResult,
  currentUrl,
  defaultShouldRevalidate,
  formAction,
  nextUrl,
}: ShouldRevalidateFunctionArgs) {
  if (
    formAction &&
    new URL(formAction, currentUrl).pathname === '/resources/agents'
  ) {
    return false;
  }

  if (
    typeof actionResult === 'object' &&
    actionResult !== null &&
    'intent' in actionResult &&
    typeof actionResult.intent === 'string'
  ) {
    return false;
  }

  if (
    currentUrl.pathname === nextUrl.pathname &&
    currentUrl.search !== nextUrl.search
  ) {
    return false;
  }

  return defaultShouldRevalidate;
}
