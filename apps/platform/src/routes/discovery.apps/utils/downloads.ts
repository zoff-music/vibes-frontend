import { desktopDownloadRoot } from '@vibes/api';
import { changelogUrl } from '@vibes/shared/changelog';
import type { System } from '@vibes/shared/system';

export type { System } from '@vibes/shared/system';
export type DesktopSystem = Extract<System, 'mac' | 'windows' | 'linux'>;

export interface DesktopDownload {
  /** Short label, e.g. "Apple Silicon". */
  name: string;
  file: string;
}

export interface DesktopRelease {
  name: string;
  requirement: string;
  format: string;
  downloads: DesktopDownload[];
  help: string;
}

export const releaseNotesUrl = changelogUrl('desktop');

export const desktopSystems: DesktopSystem[] = ['mac', 'windows', 'linux'];

export const desktopReleases: Record<DesktopSystem, DesktopRelease> = {
  mac: {
    name: 'macOS',
    requirement: 'macOS 13.5 or later',
    format: '.dmg',
    downloads: [
      { name: 'Apple Silicon', file: 'Zoff-macOS-Apple-Silicon.dmg' },
      { name: 'Intel', file: 'Zoff-macOS-Intel.dmg' },
    ],
    help: 'Open the disk image and drag Zoff to Applications.',
  },
  windows: {
    name: 'Windows',
    requirement: 'Windows 10 or later, 64-bit',
    format: '.exe',
    downloads: [{ name: 'x64', file: 'Zoff-Windows-x64.exe' }],
    help: 'Run the installer. Zoff opens when it finishes.',
  },
  linux: {
    name: 'Linux',
    requirement: 'Ubuntu 24.04 or compatible, 64-bit',
    format: '.AppImage',
    downloads: [{ name: 'x64', file: 'Zoff-Linux-x64.AppImage' }],
    help: 'Mark the AppImage as executable, then open it.',
  },
};

/**
 * The published version's immutable file. Each release gets new URLs, so no
 * browser or CDN can serve a stale file or a 404 cached before it existed.
 */
export function downloadUrl(version: string, file: string): string {
  return `${desktopDownloadRoot}/v${version}/${file}`;
}

export function isDesktopSystem(system: System): system is DesktopSystem {
  return system === 'mac' || system === 'windows' || system === 'linux';
}

/** Puts the preferred Mac architecture first. */
export function orderedDownloads(
  system: DesktopSystem,
  appleSilicon: boolean,
): DesktopDownload[] {
  const { downloads } = desktopReleases[system];
  if (system !== 'mac' || appleSilicon) return downloads;

  return [...downloads].reverse();
}
