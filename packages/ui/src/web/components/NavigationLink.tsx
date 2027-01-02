import { type ComponentType, createContext } from 'preact';
import { type ComponentProps, forwardRef, useContext } from 'preact/compat';

export interface NavigationLinkProps
  extends Omit<ComponentProps<'a'>, 'href' | 'role'> {
  to: string;
  replace?: boolean;
  state?: unknown;
  prefetch?: 'intent' | 'viewport' | 'none';
  prefetchData?: boolean;
  preventScrollReset?: boolean;
  reloadDocument?: boolean;
}

// Web apps supply their router link. A native webview uses regular anchors.
export const NavigationLinkContext =
  createContext<ComponentType<NavigationLinkProps> | null>(null);

export const NavigationLink = forwardRef<
  HTMLAnchorElement,
  NavigationLinkProps
>(({ to, ...props }, ref) => {
  const Link = useContext(NavigationLinkContext);
  if (Link) return <Link {...props} ref={ref} to={to} />;
  const {
    replace,
    state,
    prefetch,
    prefetchData,
    preventScrollReset,
    reloadDocument,
    ...anchor
  } = props;
  return (
    <a
      {...anchor}
      ref={ref}
      href={to}
      {...(replace && { 'data-replace': true })}
    />
  );
});
