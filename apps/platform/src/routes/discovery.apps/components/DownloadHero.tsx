import { Await, Link } from '@kasperrt/smolter/preact';
import type { PublishedDesktopRelease } from '@vibes/api';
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
import type { DesktopReleaseData } from '../utils/publishedRelease';
import { SystemIcon } from './SystemIcon';

interface DownloadHeroProps {
  system: System;
  appleSilicon: boolean;
  /** The published desktop version; null until its files are live. */
  release: DesktopReleaseData;
}

/** The page's main action: the right download for the visitor's device. */
export function DownloadHero({
  system,
  appleSilicon,
  release,
}: DownloadHeroProps) {
  return (
    <div className="mt-7 max-w-sm">
      {isDesktopSystem(system) && (
        <Await
          resolve={release}
          fallback={
            <div role="status" className="text-theme-muted h-20 text-sm">
              Checking for the latest release…
            </div>
          }
        >
          {(published: PublishedDesktopRelease | null) => (
            <DesktopAction
              system={system}
              appleSilicon={appleSilicon}
              version={published?.version ?? null}
            />
          )}
        </Await>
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
  version: string | null;
}

function DesktopAction({ system, appleSilicon, version }: DesktopActionProps) {
  const release = desktopReleases[system];
  const [primary, alternative] = orderedDownloads(system, appleSilicon);
  if (!version) return <DesktopComingSoon name={release.name} />;

  return (
    <>
      <LinkButton
        to={downloadUrl(version, primary?.file ?? '')}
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
        {`Version ${version} · `}
        {system === 'mac' && `${primary?.name} · `}
        {release.requirement}
        {alternative && (
          <>
            {' · '}
            <a
              href={downloadUrl(version, alternative.file)}
              className="hover:text-theme focus-visible:outline-secondary underline underline-offset-2 focus-visible:outline-2"
            >
              {alternative.name} Mac
            </a>
          </>
        )}
        {' · '}
        <Link
          to="#desktop-downloads"
          prefetch="none"
          className="hover:text-theme focus-visible:outline-secondary underline underline-offset-2 focus-visible:outline-2"
        >
          Other platforms
        </Link>
      </p>
    </>
  );
}

interface DesktopComingSoonProps {
  name: string;
}

/** Shown until a release is published, so no link ever points at a missing file. */
function DesktopComingSoon({ name }: DesktopComingSoonProps) {
  return (
    <>
      <p className="border-theme bg-theme-surface text-theme-muted flex min-h-12 w-full items-center rounded-xl border px-4 text-sm">
        Zoff for {name} is on its way
      </p>
      <p className="text-theme-muted mt-3 text-xs leading-relaxed">
        Use Zoff in your browser or on your phone until it is ready.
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
