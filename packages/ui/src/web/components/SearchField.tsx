import { classNames } from '@vibes/shared';
import type { ComponentChildren, RefObject } from 'preact';
import { type ComponentProps, useRef } from 'preact/compat';
import { CloseIcon, SearchIcon } from '../icons';
import { focusRing } from './settings/styles';

interface SearchFieldProps
  extends Pick<
    ComponentProps<'input'>,
    | 'autoComplete'
    | 'disabled'
    | 'id'
    | 'maxLength'
    | 'minLength'
    | 'name'
    | 'onKeyDown'
    | 'placeholder'
    | 'required'
  > {
  combobox?: { listId: string; activeId: string; expanded: boolean };
  label: string;
  inputRef?: RefObject<HTMLInputElement | null>;
  value: string;
  onInput: (value: string) => void;
  onClear: () => void;
  clearLabel?: string;
  close?: { label: string; onClick: () => void };
  submitIcon?: boolean;
  compact?: boolean;
  children?: ComponentChildren;
}

export function SearchField({
  label,
  inputRef,
  combobox,
  value,
  onInput,
  onClear,
  clearLabel = 'Clear search',
  close,
  submitIcon = false,
  compact = false,
  children,
  placeholder = label,
  onKeyDown,
  ...props
}: SearchFieldProps) {
  const fallback = useRef<HTMLInputElement>(null);
  const ref = inputRef ?? fallback;
  const clear = () => {
    onClear();
    ref.current?.focus();
  };
  const button = classNames(
    'search-action text-theme-muted hover:text-theme inline-flex shrink-0 items-center justify-center rounded-md hover:bg-theme-hover',
    compact ? 'size-6' : 'size-9',
    focusRing,
  );
  const icon = compact ? 'size-3.5' : 'size-4';

  return (
    <div
      className={classNames(
        'search-field border-theme text-theme-muted focus-within:border-secondary focus-within:ring-secondary/25 flex w-full min-w-0 items-center gap-1 border transition-colors focus-within:ring-2',
        compact
          ? 'bg-theme h-8 rounded-lg px-1'
          : 'bg-theme-surface h-11 rounded-xl px-1',
      )}
    >
      {submitIcon && (
        <button
          type="submit"
          aria-label={label}
          title="Search (Enter)"
          className={button}
        >
          <SearchIcon className={icon} />
        </button>
      )}
      {!submitIcon && (
        <SearchIcon
          aria-hidden="true"
          className={classNames(icon, 'mx-1.5 shrink-0')}
        />
      )}
      <input
        {...props}
        ref={ref}
        {...(combobox
          ? {
              type: 'text' as const,
              role: 'combobox' as const,
              'aria-autocomplete': 'list' as const,
              'aria-expanded': combobox.expanded,
              ...(combobox.expanded && {
                'aria-controls': combobox.listId,
                'aria-activedescendant': `${combobox.listId}-${combobox.activeId}`,
              }),
            }
          : { type: 'search' as const })}
        enterKeyHint="search"
        aria-label={label}
        placeholder={placeholder}
        value={value}
        onInput={(event) => onInput(event.currentTarget.value)}
        onKeyDown={(event) => {
          if (event.isComposing) return;
          onKeyDown?.(event);
          if (
            event.defaultPrevented ||
            event.key !== 'Escape' ||
            (!value && !close)
          )
            return;
          event.preventDefault();
          event.stopPropagation();
          if (close) close.onClick();
          else clear();
        }}
        className={classNames(
          'text-theme placeholder:text-theme-subtle h-full min-w-0 flex-1 bg-transparent outline-none [&::-webkit-search-cancel-button]:hidden',
          compact ? 'text-ui' : 'text-sm',
        )}
      />
      {(value || close) && (
        <button
          type="button"
          aria-label={value ? clearLabel : (close?.label ?? clearLabel)}
          onClick={() => {
            if (value) clear();
            else close?.onClick();
          }}
          className={button}
        >
          <CloseIcon className={icon} />
        </button>
      )}
      {!value && children}
    </div>
  );
}
