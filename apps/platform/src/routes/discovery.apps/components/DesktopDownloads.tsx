import { classNames } from '@vibes/shared';
import { ArrowRightIcon, ExternalLinkIcon, LinkButton } from '@vibes/ui/web';
import { appStoreUrl, playStoreUrl } from '../../../seo/metadata';
import {
  type DesktopSystem,
  desktopReleases,
  desktopSystems,
  downloadUrl,
  orderedDownloads,
  releaseNotesUrl,
  type System,
} from '../utils/downloads';
import { DesktopScreenshots } from './DesktopScreenshots';
import { SystemIcon } from './SystemIcon';

interface DesktopDownloadsProps {
  system: System;
  appleSilicon: boolean;
  /** The published desktop version; null until its files are live. */
  version: string | null;
}

/** Every build, with the visitor's own system marked. */
export function DesktopDownloads({
  system,
  appleSilicon,
  version,
}: DesktopDownloadsProps) {
  const phone = system === 'ios' || system === 'android';

  return (
    <section
      id="desktop-downloads"
      aria-labelledby="desktop-downloads-heading"
      className="border-theme scroll-mt-8 border-t py-16 sm:py-20"
    >
      <div className="grid gap-6 lg:grid-cols-5 lg:items-end lg:gap-14">
        <div className="lg:col-span-3">
          <h2
            id="desktop-downloads-heading"
            className="font-pixel text-3xl leading-tight tracking-tight normal-case sm:text-4xl"
          >
            Download Zoff
          </h2>
          <p className="text-theme-muted mt-5 max-w-xl leading-relaxed sm:text-lg">
            Keep your favourite rooms in a sidebar, control playback from your
            keyboard and media keys, and pop the player out while you work.
          </p>
        </div>
        <p className="text-theme-muted text-sm leading-relaxed lg:col-span-2">
          {updateNote(version)}
        </p>
      </div>

      <DesktopScreenshots />

      <ul className="mt-10 grid gap-4 md:grid-cols-3">
        {desktopSystems.map((id) => (
          <SystemCard
            key={id}
            system={id}
            current={system === id}
            appleSilicon={appleSilicon}
            version={version}
          />
        ))}
      </ul>

      <div className="border-theme bg-theme-surface mt-4 grid gap-6 rounded-2xl border p-6 sm:grid-cols-[1fr_auto] sm:items-center">
        <div className="flex items-start gap-4">
          <SystemIcon
            system="ios"
            className="text-theme-muted mt-1 size-6 shrink-0"
          />
          <div>
            <h3 className="font-pixel text-lg normal-case">On your phone</h3>
            <p className="text-theme-muted mt-1 text-sm">
              Join rooms, add songs and use your phone as a remote.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <LinkButton
            to={appStoreUrl}
            variant={phone && system === 'ios' ? 'primary' : 'tertiary'}
            contentAlignment="between"
            className="min-h-11 flex-1 gap-3 sm:flex-none"
          >
            App Store
            <ArrowRightIcon aria-hidden="true" className="size-4 shrink-0" />
          </LinkButton>
          <LinkButton
            to={playStoreUrl}
            variant={phone && system === 'android' ? 'primary' : 'tertiary'}
            contentAlignment="between"
            className="min-h-11 flex-1 gap-3 sm:flex-none"
          >
            Google Play
            <ArrowRightIcon aria-hidden="true" className="size-4 shrink-0" />
          </LinkButton>
        </div>
      </div>

      <LinkButton
        to={releaseNotesUrl}
        variant="ghost"
        target="_blank"
        rel="noopener noreferrer"
        className="mt-6 min-h-11 gap-2"
      >
        Release notes
        <ExternalLinkIcon aria-hidden="true" className="size-4" />
      </LinkButton>
    </section>
  );
}

function updateNote(version: string | null) {
  if (!version) {
    return 'The desktop apps are on their way. Download links appear here as soon as they are ready.';
  }

  return `Version ${version}. The app tells you when an update is out; one click installs it and restarts.`;
}

interface SystemCardProps {
  system: DesktopSystem;
  current: boolean;
  appleSilicon: boolean;
  /** The published version; null until its files are live. */
  version: string | null;
}

function SystemCard({
  system,
  current,
  appleSilicon,
  version,
}: SystemCardProps) {
  const release = desktopReleases[system];
  const downloads = orderedDownloads(system, appleSilicon);

  return (
    <li
      className={classNames(
        'bg-theme-surface flex flex-col rounded-2xl border p-6',
        current ? 'border-secondary shadow-secondary-soft' : 'border-theme',
      )}
      {...(current && { 'aria-current': 'true' })}
    >
      <div className="flex items-center justify-between gap-3">
        <SystemIcon
          system={system}
          className={classNames(
            'size-8',
            current ? 'dark:text-secondary text-cyan-700' : 'text-theme-muted',
          )}
        />
        {current && (
          <span className="bg-secondary/15 dark:text-secondary rounded-full px-2.5 py-1 text-xs font-medium text-cyan-800">
            Your system
          </span>
        )}
      </div>
      <h3 className="font-pixel mt-5 text-xl normal-case">{release.name}</h3>
      <p className="text-theme-muted mt-1 text-sm">{release.requirement}</p>
      <p className="text-theme-muted mt-4 text-sm leading-relaxed">
        {release.help}
      </p>
      <div className="mt-auto flex flex-col gap-2 pt-6">
        {!version && (
          <p className="border-theme text-theme-muted flex min-h-11 items-center rounded-xl border border-dashed px-4 text-sm">
            Coming soon
          </p>
        )}
        {version &&
          downloads.map((download, index) => (
            <LinkButton
              key={download.file}
              to={downloadUrl(version, download.file)}
              variant={current && index === 0 ? 'primary' : 'tertiary'}
              contentAlignment="between"
              className="min-h-11 gap-3"
              aria-label={`Download Zoff for ${release.name}, ${download.name}`}
            >
              <span>
                {system === 'mac' ? download.name : 'Download'}
                <span className="ml-2 opacity-70">{release.format}</span>
              </span>
              <ArrowRightIcon aria-hidden="true" className="size-4 shrink-0" />
            </LinkButton>
          ))}
      </div>
    </li>
  );
}
