import { classNames } from '@vibes/shared';
import type {
  ButtonContentAlignment,
  ButtonShape,
  ButtonSize,
  ButtonVariant,
} from './Button';

interface Options {
  variant?: ButtonVariant;
  size?: ButtonSize;
  shape?: ButtonShape;
  contentAlignment?: ButtonContentAlignment;
  className?: string;
}
export function buttonClassName({
  variant = 'primary',
  size = 'medium',
  shape = 'rounded',
  contentAlignment = 'center',
  className = '',
}: Options) {
  const baseClasses =
    'inline-flex cursor-pointer appearance-none items-center border font-sans text-sm font-medium tracking-normal transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-2 focus-visible:ring-offset-theme disabled:cursor-not-allowed disabled:opacity-50';

  const contentAlignmentClasses: Record<ButtonContentAlignment, string> = {
    center: 'justify-center',
    between: 'justify-between text-left',
  };

  const variantClasses: Record<ButtonVariant, string> = {
    primary:
      'border-transparent bg-primary text-on-primary shadow-xs hover:brightness-108 active:scale-press',
    secondary:
      'border-transparent bg-secondary text-on-secondary shadow-xs hover:opacity-90 active:scale-press',
    tertiary:
      'border border-theme bg-theme-surface text-theme hover:border-theme-strong hover:bg-theme-elevated',
    'tertiary-active':
      'border border-theme-strong bg-theme-elevated text-theme shadow-xs hover:bg-theme-hover',
    ghost: classNames(
      'border-transparent bg-transparent text-theme-muted hover:bg-theme-hover active:bg-theme-elevated',
      size !== 'icon' && 'hover:text-theme',
    ),
    destructive:
      'border border-error/40 bg-transparent text-error hover:bg-error/10',
    red: 'border border-red-400 bg-youtube text-white shadow-youtube hover:bg-red-500',
    green:
      'border border-green-300 bg-green-500 text-green-950 shadow-lg shadow-green-500/30 hover:bg-green-400',
    orange:
      'border border-orange-300 bg-soundcloud text-on-soundcloud shadow-soundcloud hover:bg-orange-400',
    cyan: 'border border-cyan-200 bg-secondary text-on-secondary shadow-cyan hover:bg-cyan-300',
    magenta:
      'border border-fuchsia-400 bg-fuchsia-700 text-white shadow-lg shadow-fuchsia-500/30 hover:bg-fuchsia-600',
  };

  const sizeClasses: Record<ButtonSize, string> = {
    none: '',
    small: 'control-button h-9 px-3.5 text-xs',
    medium: 'control-button h-10 px-4 text-sm',
    field: 'h-11 px-4 text-sm',
    large: 'h-11 px-5 text-sm',
    icon: 'control-icon h-9 w-9 shrink-0 p-0',
  };

  return classNames(
    baseClasses,
    shape === 'pill'
      ? 'rounded-full'
      : size === 'icon'
        ? 'rounded-lg'
        : 'rounded-xl',
    contentAlignmentClasses[contentAlignment],
    variantClasses[variant],
    sizeClasses[size],
    size === 'icon' &&
      (variant === 'ghost' ||
        variant === 'tertiary' ||
        variant === 'tertiary-active') &&
      'hover:text-theme',
    String(className ?? ''),
  );
}
