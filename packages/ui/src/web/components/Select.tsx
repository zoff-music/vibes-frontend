import type { ComponentProps } from 'preact/compat';
import { fieldControlClassName } from './fieldControlStyles';

type SelectProps<T> = T extends unknown
  ? Omit<T, 'style' | 'className'>
  : never;

export function Select({
  children,
  ...props
}: SelectProps<ComponentProps<'select'>>) {
  return (
    <select className={fieldControlClassName()} {...props}>
      {children}
    </select>
  );
}
