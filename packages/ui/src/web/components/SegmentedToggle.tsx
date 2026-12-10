import { classNames } from '@vibes/shared';
import React from 'preact/compat';

interface SegmentedToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: React.ReactNode;
  description?: React.ReactNode;
  disabled?: boolean;
  variant?: 'card' | 'plain-full' | 'inline';
  size?: 'normal' | 'comfortable';
  id?: string;
  name?: string;
}

export function SegmentedToggle({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  variant = 'card',
  size = 'normal',
  id,
  name,
}: SegmentedToggleProps) {
  const generatedId = React.useId();
  const inputId = id || generatedId;

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (disabled) return;

    onChange(event.currentTarget.checked);
  };

  const control = (
    <div className="relative inline-flex shrink-0 items-center">
      <input
        id={inputId}
        {...(name && { name })}
        type="checkbox"
        {...(label && { 'aria-labelledby': `${inputId}-label` })}
        {...(description && {
          'aria-describedby': `${inputId}-description`,
        })}
        checked={checked}
        onChange={handleChange}
        disabled={disabled}
        className="peer sr-only"
      />
      <span
        aria-hidden="true"
        className={classNames(
          'relative inline-flex shrink-0 items-center rounded-full border p-0.5 transition-colors duration-150 peer-focus-visible:outline-hidden peer-focus-visible:ring-2 peer-focus-visible:ring-secondary peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-theme',
          size === 'comfortable' ? 'h-7 w-12' : 'h-6 w-11',
          checked ? 'border-primary bg-primary' : 'border-theme bg-theme-hover',
        )}
      >
        <span
          className={classNames(
            'block rounded-full bg-white shadow-xs transition-transform duration-150',
            size === 'comfortable' ? 'size-5.5' : 'size-4.5',
            checked
              ? size === 'comfortable'
                ? 'translate-x-5'
                : 'translate-x-5'
              : 'translate-x-0',
          )}
        />
      </span>
    </div>
  );

  if (label || description) {
    const labelClass =
      variant === 'plain-full'
        ? 'group flex w-full flex-wrap items-center justify-between gap-3 border-0 bg-transparent p-0 transition-all'
        : 'group flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-theme bg-theme-surface p-5 transition-all';

    return (
      <label
        htmlFor={inputId}
        className={classNames(
          labelClass,
          !disabled
            ? 'cursor-pointer hover:border-theme-strong'
            : 'cursor-not-allowed opacity-60',
        )}
      >
        <div className="min-w-20 flex-1">
          {label && (
            <div
              id={`${inputId}-label`}
              className="text-theme text-sm font-medium"
            >
              {label}
            </div>
          )}
          {description && (
            <div
              id={`${inputId}-description`}
              className="text-theme-muted mt-0.5 text-xs"
            >
              {description}
            </div>
          )}
        </div>
        {control}
      </label>
    );
  }

  return (
    <label
      htmlFor={inputId}
      className={classNames(
        'relative inline-flex items-center',
        disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
        variant === 'plain-full' && 'w-full',
      )}
    >
      {control}
    </label>
  );
}
