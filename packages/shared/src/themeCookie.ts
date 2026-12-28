import { safeWrap } from '@vibes/shared/wrap';
import type { ColorScheme } from './types';

export const themeCookieName = 'preferences';

// The live store requires its own preference version. First paint also accepts
// older theme-only cookies before the store has been initialized.
export function readThemeCookie(
  cookieHeader: string | null,
  requiredVersion?: number,
): ColorScheme | null {
  const cookie = cookieHeader
    ?.split(';')
    .map((value) => value.trim())
    .find((value) => value.startsWith(`${themeCookieName}=`));

  if (!cookie) return null;

  const [error, preferences] = safeWrap((): unknown => {
    const encoded = decodeURIComponent(
      cookie.slice(themeCookieName.length + 1),
    );
    const value = encoded
      .replace(/^"|"$/g, '')
      .replace(/-/g, '+')
      .replace(/_/g, '/');

    return JSON.parse(atob(value));
  });

  if (
    error ||
    !preferences ||
    typeof preferences !== 'object' ||
    !('theme' in preferences)
  ) {
    return null;
  }

  if (
    requiredVersion !== undefined &&
    (!('version' in preferences) || preferences.version !== requiredVersion)
  ) {
    return null;
  }

  const { theme } = preferences;
  return theme === 'dark' || theme === 'light' || theme === 'auto'
    ? theme
    : null;
}

export function getThemeFromCookies(cookieHeader: string | null): ColorScheme {
  return readThemeCookie(cookieHeader) ?? 'auto';
}

export function getThemeClass(cookieHeader: string | null): string {
  const theme = getThemeFromCookies(cookieHeader);

  if (theme === 'dark') return 'dark';

  if (theme === 'light') return 'theme-light';

  return '';
}
