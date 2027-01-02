import { classNames } from '@vibes/shared';
import { CloseIcon } from '@vibes/ui/web';
import type { ComponentChildren } from 'preact';
import { toolButton, toolIdle } from '../utils/desktopStyles';

interface PageHeaderProps {
  title: string;
  subtitle?: ComponentChildren;
  icon?: ComponentChildren;
  actions?: ComponentChildren;
  onClose?: () => void;
  closeLabel?: string;
  className?: string;
}

/** Title bar for pages that open in a room's content area. */
export function PageHeader({
  title,
  subtitle,
  icon,
  actions,
  onClose,
  closeLabel = 'Close',
  className,
}: PageHeaderProps) {
  return (
    <header
      className={classNames(
        'flex min-h-14 w-full shrink-0 items-center gap-3 px-6 pt-5 pb-3',
        className,
      )}
    >
      {icon}
      <div className="min-w-0 flex-1">
        <h1 className="font-pixel text-theme truncate text-lg normal-case">
          {title}
        </h1>
        {subtitle && (
          <p className="text-theme-muted mt-0.5 truncate text-xs">{subtitle}</p>
        )}
      </div>
      {actions}
      {onClose && (
        <button
          type="button"
          aria-label={closeLabel}
          title={`${closeLabel} (Esc)`}
          onClick={onClose}
          className={classNames(toolButton, toolIdle)}
        >
          <CloseIcon className="size-4" />
        </button>
      )}
    </header>
  );
}
