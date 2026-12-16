import { classNames } from '@vibes/shared';
import type { ReactNode } from 'preact/compat';
import { publicAssetUrl } from '../assets';
import headerLogo from '../assets/logo-header.webp';
import headerLogo48 from '../assets/logo-header-48.webp?no-inline';
import headerLogo96 from '../assets/logo-header-96.webp?no-inline';
import headerLogo128 from '../assets/logo-header-128.webp?no-inline';

interface SiteHeaderProps {
  brand: ReactNode;
  navigation: ReactNode;
  actions?: ReactNode;
  center?: ReactNode;
  navigationLabel?: string;
}

export function SiteHeader({
  brand,
  navigation,
  actions,
  center,
  navigationLabel = 'Product navigation',
}: SiteHeaderProps) {
  return (
    <header className="site-header border-theme sticky top-0 z-30 w-full border-b bg-[color-mix(in_srgb,var(--theme-bg)_88%,transparent)] backdrop-blur-md [view-transition-name:site-header]">
      <div
        className={classNames(
          'product-content mx-auto grid min-h-14 w-full max-w-7xl grid-cols-[auto_minmax(0,1fr)] items-center gap-2 px-3 py-2 sm:gap-4 sm:px-5',
          Boolean(center) && 'lg:grid-cols-[1fr_auto_1fr]',
          Boolean(actions) &&
            'sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:gap-x-1',
        )}
      >
        {brand}
        {center && (
          <div className="col-span-2 row-start-2 justify-self-center pt-1 pb-1 lg:col-span-1 lg:col-start-2 lg:row-start-1 lg:py-0">
            {center}
          </div>
        )}
        {navigation && (
          <nav
            aria-label={navigationLabel}
            className={classNames(
              'col-start-2 row-start-1 flex min-w-0 flex-wrap items-center justify-end gap-1 justify-self-end [view-transition-name:site-navigation]',
              Boolean(center) && 'lg:col-start-3',
              Boolean(actions) &&
                'max-sm:col-span-2 max-sm:row-start-2 max-sm:w-full max-sm:flex-nowrap max-sm:justify-between max-sm:gap-0 max-sm:overflow-x-auto max-sm:[&>a]:h-10 max-sm:[&>a]:grow max-sm:[&>a]:justify-center max-sm:[&>a]:px-1 max-sm:[&>a]:focus-visible:ring-inset',
            )}
          >
            {navigation}
          </nav>
        )}
        {actions && (
          <div className="col-start-2 row-start-1 flex items-center gap-1 justify-self-end sm:col-start-3">
            {actions}
          </div>
        )}
      </div>
    </header>
  );
}

export function SiteBrand() {
  return (
    <>
      <picture className="block size-8 shrink-0 overflow-hidden rounded-full">
        <source
          type="image/webp"
          sizes="32px"
          srcSet={`${headerLogo48} 48w, ${headerLogo96} 96w, ${headerLogo128} 128w, ${headerLogo} 256w`}
        />
        <img
          src={publicAssetUrl('logo.png')}
          alt=""
          width={256}
          height={256}
          className="size-8 translate-y-[2.7%] scale-[1.236] transition-transform duration-200 motion-safe:group-hover:scale-125"
        />
      </picture>
      <span className="font-pixel text-theme text-base leading-none tracking-tight normal-case">
        Zoff
      </span>
    </>
  );
}

export const siteBrandLinkClassName =
  'group flex w-fit shrink-0 cursor-pointer items-center justify-self-start gap-2.5 rounded-lg py-1 transition-opacity [view-transition-name:site-brand] hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary';

export const siteNavigationClassName =
  'inline-flex h-8 cursor-pointer items-center rounded-lg px-1.5 sm:px-3 text-sm font-medium max-[365px]:px-1 text-theme-muted transition-colors duration-150 hover:bg-theme-hover hover:text-theme focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary aria-[current=page]:bg-theme-elevated aria-[current=page]:text-theme';
