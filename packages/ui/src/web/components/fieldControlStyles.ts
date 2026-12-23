import { classNames } from '@vibes/shared';

interface FieldControlOptions {
  variant?: 'default' | 'inset' | 'compact';
  trailingAction?: boolean;
}

export function fieldControlClassName({
  variant = 'default',
  trailingAction = false,
}: FieldControlOptions = {}) {
  return classNames(
    'min-w-0 border border-theme text-theme placeholder:text-theme-subtle outline-none transition-shadow focus:border-secondary focus:ring-2 focus:ring-secondary/25 aria-invalid:border-error aria-invalid:focus:border-error aria-invalid:focus:ring-error/30 disabled:opacity-50',
    variant === 'default' ? 'bg-theme-surface' : 'bg-theme',
    variant === 'compact'
      ? 'settings-control h-8 rounded-lg px-2 text-ui'
      : 'h-11 rounded-xl text-sm',
    variant !== 'compact' && (trailingAction ? 'pl-3.5 pr-20' : 'px-3.5'),
  );
}
