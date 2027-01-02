import { safeWrap } from '../wrap';

// Persistence is optional in privacy mode and unavailable during SSR.
export const browserStorage = {
  getItem: (name: string) =>
    typeof window === 'undefined'
      ? null
      : (safeWrap(() => window.localStorage.getItem(name))[1] ?? null),
  setItem: (name: string, value: string) => {
    if (typeof window === 'undefined') return;
    safeWrap(() => window.localStorage.setItem(name, value));
  },
  removeItem: (name: string) => {
    if (typeof window === 'undefined') return;
    safeWrap(() => window.localStorage.removeItem(name));
  },
};
