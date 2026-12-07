import { classNames } from '@vibes/shared';
import type { ComponentProps } from 'preact/compat';
import { fieldControlClassName } from './fieldControlStyles';

type SelectProps<T> = T extends unknown
  ? Omit<T, 'style' | 'className'>
  : never;

export function Select(props: SelectProps<ComponentProps<'select'>>) {
  return (
    <select
      className={classNames(fieldControlClassName, 'border-theme')}
      {...props}
    />
  );
}
