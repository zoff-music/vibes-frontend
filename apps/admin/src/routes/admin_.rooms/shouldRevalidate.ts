import type { ShouldRevalidateFunctionArgs } from '@kasperrt/smolter/preact';
import { shouldRevalidate as shouldRevalidatePage } from '../../utils/shouldRevalidate';

export function shouldRevalidate(args: ShouldRevalidateFunctionArgs): boolean {
  const { actionResult } = args;
  if (
    typeof actionResult === 'object' &&
    actionResult !== null &&
    ('success' in actionResult || 'error' in actionResult)
  ) {
    return false;
  }

  return shouldRevalidatePage(args);
}
