import { forwardRef } from 'preact/compat';
import type {
  ButtonContentAlignment,
  ButtonShape,
  ButtonSize,
  ButtonVariant,
} from './Button';
import { buttonClassName } from './buttonStyles';
import {
  NavigationLink as Link,
  type NavigationLinkProps,
} from './NavigationLink';

export interface LinkButtonProps
  extends Omit<NavigationLinkProps, 'className' | 'style'> {
  className?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  shape?: ButtonShape;
  contentAlignment?: ButtonContentAlignment;
}

export const LinkButton = forwardRef<HTMLAnchorElement, LinkButtonProps>(
  ({ variant, size, shape, contentAlignment, className, ...props }, ref) => {
    return (
      <Link
        {...props}
        ref={ref}
        className={buttonClassName({
          variant,
          size,
          shape,
          contentAlignment,
          className,
        })}
      />
    );
  },
);
