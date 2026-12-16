import { Await } from '@kasperrt/smolter/preact';
import { classNames } from '@vibes/shared';
import { ArrowRightIcon, ExternalLinkIcon, LinkButton } from '@vibes/ui/web';
import {
  type DesktopSystem,
  desktopReleases,
  desktopSystems,
  downloadUrl,
  orderedDownloads,
  releaseNotesUrl,
  type System,
} from '../utils/downloads';
import type { DesktopVersion } from '../utils/publishedVersion';
import { DesktopScreenshots } from './DesktopScreenshots';
import { SystemIcon } from './SystemIcon';

interface DesktopDownloadsProps {
  system: System;
  appleSilicon: boolean;
  /** The published desktop version; null until its files are live. */
  version: DesktopVersion;
}

const desktopHighlights = [
  {
    title: 'Pinned room sidebar',
    body: 'Jump between favourite and recent rooms without losing your place.',
  },
  {
    title: 'Hardware media keys',
    body: 'Play, pause, and skip from your keyboard even while working in other apps.',
  },
  {
    title: 'Floating mini-player',
    body: 'Pop the video player out into an always-on-top window while you browse.',
  },
  {
    title: 'Cover-art adaptive theme',
    body: 'Subtle background tinting that shifts smoothly with the track artwork.',
  },
];

/** Every desktop build, with the visitor's own system marked. */
export function DesktopDownloads({
  system,
  appleSilicon,
  version,
}: DesktopDownloadsProps) {
  return (
    <section
      id="desktop-downloads"
      aria-labelledby="desktop-downloads-heading"
      className="border-theme scroll-mt-16 border-t py-14 sm:py-18"
    >
      <div className="grid gap-6 lg:grid-cols-5 lg:items-end lg:gap-12">
        <div className="lg:col-span-3">
          <p className="dark:text-secondary mb-2 text-sm font-medium text-cyan-800">
            Desktop app
          </p>
          <h2
            id="desktop-downloads-heading"
            className="font-pixel text-3xl leading-tight tracking-tight normal-case sm:text-4xl"
          >
            Download Zoff for macOS, Windows or Linux.
          </h2>
          <p className="text-theme-muted mt-4 max-w-xl leading-relaxed sm:text-lg">
            Keep your favourite rooms in a sidebar, control playback from your
            keyboard and media keys, and pop the player out while you work.
          </p>
        </div>
        <p className="text-theme-muted text-sm leading-relaxed lg:col-span-2">
          <Await resolve={version} fallback="Checking for the latest release…">
            {updateNote}
          </Await>
        </p>
      </div>

      <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {desktopHighlights.map((item) => (
          <li
            key={item.title}
            className="border-theme bg-theme-surface rounded-2xl border p-4"
          >
            <h3 className="text-theme font-sans text-sm font-medium tracking-normal normal-case">
              {item.title}
            </h3>
            <p className="text-theme-muted mt-1.5 text-xs leading-relaxed">
              {item.body}
            </p>
          </li>
        ))}
      </ul>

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

      <LinkButton
        to={releaseNotesUrl}
        variant="ghost"
        target="_blank"
        rel="noopener noreferrer"
        className="mt-6 min-h-11 gap-2 rounded-xl"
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
  version: DesktopVersion;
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
        <Await
          resolve={version}
          fallback={downloads.map((download) => (
            <div
              key={download.file}
              aria-hidden="true"
              className="bg-theme-elevated h-11 rounded-xl"
            />
          ))}
        >
          {(published: string | null) => (
            <>
              {!published && (
                <p className="border-theme text-theme-muted flex min-h-11 items-center rounded-xl border border-dashed px-4 text-sm">
                  Coming soon
                </p>
              )}
              {published &&
                downloads.map((download, index) => (
                  <LinkButton
                    key={download.file}
                    to={downloadUrl(published, download.file)}
                    variant={current && index === 0 ? 'primary' : 'tertiary'}
                    contentAlignment="between"
                    className="min-h-11 gap-3"
                  >
                    <span>
                      {system === 'mac' ? download.name : 'Download'}
                      <span className="ml-2">{release.format}</span>
                      <span className="sr-only">
                        {system === 'mac'
                          ? ' — Download Zoff for macOS'
                          : ` — Zoff for ${release.name}, ${download.name}`}
                      </span>
                    </span>
                    <ArrowRightIcon
                      aria-hidden="true"
                      className="size-4 shrink-0"
                    />
                  </LinkButton>
                ))}
            </>
          )}
        </Await>
      </div>
    </li>
  );
}
