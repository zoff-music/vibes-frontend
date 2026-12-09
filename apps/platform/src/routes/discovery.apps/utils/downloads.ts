import type { System } from '../../../utils/system';

export type { System } from '../../../utils/system';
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

const downloadRoot = 'https://assets.zoff.me/desktop';

export const releaseNotesUrl =
  'https://github.com/zoff-music/vibes-frontend/commits/main/apps/desktop';

export const desktopSystems: DesktopSystem[] = ['mac', 'windows', 'linux'];

export const desktopReleases: Record<DesktopSystem, DesktopRelease> = {
  mac: {
    name: 'macOS',
    requirement: 'macOS 13.5 or later',
    format: '.zip',
    downloads: [
      { name: 'Apple Silicon', file: 'Zoff-macOS-Apple-Silicon.zip' },
      { name: 'Intel', file: 'Zoff-macOS-Intel.zip' },
    ],
    help: 'Open the download and move Zoff to Applications.',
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
    requirement: 'Ubuntu 22.04 or compatible, 64-bit',
    format: '.AppImage',
    downloads: [{ name: 'x64', file: 'Zoff-Linux-x64.AppImage' }],
    help: 'Mark the AppImage as executable, then open it.',
  },
};

export function downloadUrl(file: string): string {
  return `${downloadRoot}/${file}`;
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
