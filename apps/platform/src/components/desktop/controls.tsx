import { classNames } from '@vibes/shared';
import { CloseIcon } from '@vibes/ui/web';
import type { ComponentChildren } from 'preact';
import type { ComponentProps } from 'preact/compat';
import { focusRing, toolButton, toolIdle } from './desktopStyles';

// macOS-style form building blocks: inset grouped sections, label/control
// rows, switches and segmented controls, tinted with Zoff's pink accent.

export const textField =
  'h-7 w-full min-w-0 rounded-md border border-theme bg-theme px-2 text-ui text-theme placeholder:text-theme-subtle outline-none transition-shadow focus:border-secondary focus:ring-3 focus:ring-secondary/25 disabled:opacity-50';

interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  label: string;
  name?: string;
}

export function Switch({
  checked,
  onChange,
  disabled = false,
  label,
  name,
}: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={classNames(
        'relative inline-flex h-5.5 w-9.5 shrink-0 items-center rounded-full border transition-colors duration-150 disabled:opacity-40',
        focusRing,
        checked && 'border-primary bg-primary',
        !checked &&
          'border-black/10 bg-black/10 dark:border-white/10 dark:bg-white/15',
      )}
    >
      {name && <input type="hidden" name={name} value={String(checked)} />}
      <span
        aria-hidden="true"
        className={classNames(
          'size-4.5 rounded-full bg-white shadow-sm transition-transform duration-150',
          checked ? 'translate-x-4.25' : 'translate-x-0.25',
        )}
      />
    </button>
  );
}

interface SegmentedProps<T extends string> {
  value: T;
  options: readonly (readonly [T, string])[];
  onChange: (value: T) => void;
  label: string;
  disabled?: boolean;
  className?: string;
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
  disabled = false,
  className,
}: SegmentedProps<T>) {
  return (
    <fieldset
      aria-label={label}
      className={classNames(
        'border-theme bg-theme-hover m-0 inline-flex min-w-0 h-7 items-center gap-0.5 rounded-md border p-0.5',
        disabled && 'opacity-50',
        className,
      )}
    >
      {options.map(([option, optionLabel]) => {
        const active = option === value;
        return (
          <button
            key={option}
            type="button"
            aria-pressed={active}
            disabled={disabled}
            onClick={() => onChange(option)}
            className={classNames(
              'flex h-full min-w-0 flex-1 items-center justify-center rounded px-3 text-xs font-medium whitespace-nowrap transition-colors',
              focusRing,
              active && 'bg-theme-elevated text-theme shadow-xs',
              !active && 'text-theme-muted hover:text-theme',
            )}
          >
            {optionLabel}
          </button>
        );
      })}
    </fieldset>
  );
}

interface FormSectionProps {
  id?: string;
  title?: string;
  description?: ComponentChildren;
  footer?: ComponentChildren;
  children: ComponentChildren;
  className?: string;
  /** Lets a row's popup (such as suggestions) float outside the group. */
  overflow?: boolean;
}

export function FormSection({
  id,
  title,
  description,
  footer,
  children,
  className,
  overflow = false,
}: FormSectionProps) {
  return (
    <section
      {...(id && { id, tabIndex: -1 })}
      className={classNames('min-w-0 outline-none', className)}
    >
      {title && (
        <div className="mb-2 px-1">
          <h2 className="text-theme text-ui font-semibold">{title}</h2>
          {description && (
            <p className="text-theme-muted text-caption mt-0.5 leading-snug">
              {description}
            </p>
          )}
        </div>
      )}
      <div
        className={classNames(
          'border-theme bg-theme-surface divide-theme relative divide-y rounded-xl border',
          !overflow && 'overflow-hidden',
        )}
      >
        {children}
      </div>
      {footer && (
        <p className="text-theme-subtle text-caption mt-1.5 px-1 leading-relaxed">
          {footer}
        </p>
      )}
    </section>
  );
}

interface FormRowProps {
  id?: string;
  label: ComponentChildren;
  description?: ComponentChildren;
  htmlFor?: string;
  children?: ComponentChildren;
  className?: string;
}

export function FormRow({
  id,
  label,
  description,
  htmlFor,
  children,
  className,
}: FormRowProps) {
  const Label = htmlFor ? 'label' : 'div';
  return (
    <div
      {...(id && { id, tabIndex: -1 })}
      className={classNames(
        'flex min-h-12 items-center justify-between gap-6 px-4 py-2.5 outline-none',
        className,
      )}
    >
      <Label {...(htmlFor && { htmlFor })} className="min-w-0">
        <span className="text-theme text-ui block">{label}</span>
        {description && (
          <span className="text-theme-muted text-caption mt-0.5 block leading-snug">
            {description}
          </span>
        )}
      </Label>
      {children && (
        <div className="flex shrink-0 items-center gap-2">{children}</div>
      )}
    </div>
  );
}

type PushButtonProps = Omit<ComponentProps<'button'>, 'type'> & {
  variant?: 'primary' | 'secondary' | 'plain' | 'destructive';
  type?: 'button' | 'submit';
  disabled?: boolean;
};

export function pushButton(
  variant: PushButtonProps['variant'] = 'secondary',
  className?: string,
) {
  return classNames(
    'inline-flex h-7 shrink-0 items-center justify-center gap-1.5 rounded-md px-3 text-ui font-medium whitespace-nowrap transition-colors disabled:pointer-events-none disabled:opacity-40',
    focusRing,
    variant === 'primary' &&
      'bg-primary text-on-primary shadow-xs hover:bg-primary-muted',
    variant === 'secondary' &&
      'border-theme bg-theme-elevated text-theme border shadow-xs hover:bg-theme-hover',
    variant === 'plain' &&
      'text-theme-muted hover:bg-theme-hover hover:text-theme',
    variant === 'destructive' &&
      'border-theme bg-theme-elevated text-error border shadow-xs hover:bg-error/10',
    className,
  );
}

export function PushButton({
  variant = 'secondary',
  type = 'button',
  className,
  children,
  ...props
}: PushButtonProps) {
  return (
    <button
      {...props}
      type={type}
      className={pushButton(variant, className as string | undefined)}
    >
      {children}
    </button>
  );
}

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
