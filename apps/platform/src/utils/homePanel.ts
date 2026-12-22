import type { HomeLoaderData } from '../routes/_index/loader';

interface RetainedHome {
  experience: string;
  data: HomeLoaderData;
  settings: boolean;
}

let activeHome: RetainedHome | undefined;

// Retain only the mounted homepage, including its pending optional data.
export function retainHomeData(
  experience: string,
  data: HomeLoaderData,
  settings: boolean,
) {
  const owner = { experience, data, settings };
  activeHome = owner;

  return () => {
    if (activeHome === owner) activeHome = undefined;
  };
}

export function getRetainedHomeData(
  experience: string,
  openingSettings: boolean,
) {
  return activeHome?.experience === experience &&
    (openingSettings || activeHome.settings)
    ? activeHome.data
    : undefined;
}

export function homeSettingsTab(pathname: string) {
  if (/^\/settings\/agents\/?$/.test(pathname)) return 'agents';
  if (/^\/settings\/device\/?$/.test(pathname)) return 'general';
  return undefined;
}

export function deviceSettingsBase(pathname: string) {
  if (pathname === '/' || homeSettingsTab(pathname)) return '/';
  return /^(\/remotes\/[^/]+)(?:\/settings\/device)?\/?$/.exec(pathname)?.[1];
}
