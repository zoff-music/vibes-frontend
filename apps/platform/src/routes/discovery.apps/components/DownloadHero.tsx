import { ArrowRightIcon, LinkButton } from '@vibes/ui/web';
import { appStoreUrl, playStoreUrl } from '../../../seo/metadata';
import {
  type DesktopSystem,
  desktopReleases,
  downloadUrl,
  isDesktopSystem,
  orderedDownloads,
  type System,
} from '../utils/downloads';
import { SystemIcon } from './SystemIcon';

interface DownloadHeroProps {
  system: System;
  appleSilicon: boolean;
}

/** The page's main action: the right download for the visitor's device. */
export function DownloadHero({ system, appleSilicon }: DownloadHeroProps) {
  return (
    <div className="mt-7 max-w-sm">
      {isDesktopSystem(system) && (
        <DesktopAction system={system} appleSilicon={appleSilicon} />
      )}
      {system === 'ios' && (
        <StoreAction system="ios" label="Download on the App Store" />
      )}
      {system === 'android' && (
        <StoreAction system="android" label="Get it on Google Play" />
      )}
      {system === 'other' && (
        <LinkButton
          to="#desktop-downloads"
          variant="primary"
          contentAlignment="between"
          className="min-h-12 w-full gap-3"
        >
          See all downloads
          <ArrowRightIcon aria-hidden="true" className="size-4 shrink-0" />
        </LinkButton>
      )}

      <nav aria-label="Other ways to get Zoff" className="mt-3 flex gap-3">
        {system !== 'ios' && <StoreLink to={appStoreUrl} label="App Store" />}
        {system !== 'android' && (
          <StoreLink to={playStoreUrl} label="Google Play" />
        )}
        {!isDesktopSystem(system) && system !== 'other' && (
          <StoreLink to="#desktop-downloads" label="Desktop" />
        )}
      </nav>
    </div>
  );
}

interface DesktopActionProps {
  system: DesktopSystem;
  appleSilicon: boolean;
}

function DesktopAction({ system, appleSilicon }: DesktopActionProps) {
  const release = desktopReleases[system];
  const [primary, alternative] = orderedDownloads(system, appleSilicon);

  return (
    <>
      <LinkButton
        to={downloadUrl(primary?.file ?? '')}
        variant="primary"
        contentAlignment="between"
        className="min-h-12 w-full gap-3"
      >
        <span className="inline-flex items-center gap-3">
          <SystemIcon system={system} className="size-5 shrink-0" />
          Download for {release.name}
        </span>
        <ArrowRightIcon aria-hidden="true" className="size-4 shrink-0" />
      </LinkButton>
      <p className="text-theme-muted mt-3 text-xs leading-relaxed">
        {system === 'mac' && `${primary?.name} · `}
        {release.requirement}
        {alternative && (
          <>
            {' · '}
            <a
              href={downloadUrl(alternative.file)}
              className="hover:text-theme focus-visible:outline-secondary underline underline-offset-2 focus-visible:outline-2"
            >
              {alternative.name} Mac
            </a>
          </>
        )}
        {' · '}
        <a
          href="#desktop-downloads"
          className="hover:text-theme focus-visible:outline-secondary underline underline-offset-2 focus-visible:outline-2"
        >
          Other platforms
        </a>
      </p>
    </>
  );
}

interface StoreActionProps {
  system: 'ios' | 'android';
  label: string;
}

function StoreAction({ system, label }: StoreActionProps) {
  return (
    <LinkButton
      to={system === 'ios' ? appStoreUrl : playStoreUrl}
      variant="primary"
      contentAlignment="between"
      className="min-h-12 w-full gap-3"
    >
      <span className="inline-flex items-center gap-3">
        <SystemIcon system={system} className="size-5 shrink-0" />
        {label}
      </span>
      <ArrowRightIcon aria-hidden="true" className="size-4 shrink-0" />
    </LinkButton>
  );
}

interface StoreLinkProps {
  to: string;
  label: string;
}

function StoreLink({ to, label }: StoreLinkProps) {
  return (
    <LinkButton
      to={to}
      variant="tertiary"
      contentAlignment="between"
      className="min-h-11 flex-1 gap-3"
    >
      {label}
      <ArrowRightIcon aria-hidden="true" className="size-4 shrink-0" />
    </LinkButton>
  );
}
