import { classNames } from '@vibes/shared';
import React from 'preact/compat';
import { fieldControlClassName } from './fieldControlStyles';

interface InputOptions {
  label?: string;
  error?: string;
  containerClassName?: string;
}

type InputProps<T> = T extends unknown
  ? Omit<T, 'className' | 'style'> & InputOptions
  : never;

type Props = InputProps<React.ComponentProps<'input'>>;

export const Input: React.FC<Props> = ({
  label,
  error,
  id,
  containerClassName = 'mb-4',
  ...props
}) => {
  const generatedId = React.useId();
  const inputId = id || generatedId;
  const errorId = `${inputId}-error`;

  return (
    <div className={classNames('w-full', containerClassName)}>
      {label && (
        <label
          htmlFor={inputId}
          className="text-theme-muted mb-2 block text-sm font-medium"
        >
          {label}
        </label>
      )}
      <input
        id={inputId}
        {...(error && {
          'aria-describedby': errorId,
          'aria-invalid': true,
        })}
        className={classNames(
          fieldControlClassName,
          'w-full',
          error ? 'border-error' : 'border-theme',
        )}
        {...props}
      />
      {error && (
        <p id={errorId} className="text-error mt-1 ml-1 text-xs">
          {error}
        </p>
      )}
    </div>
  );
};
