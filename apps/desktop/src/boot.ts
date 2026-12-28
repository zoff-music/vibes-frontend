import { getThemeClass } from '@vibes/shared/theme-cookie';

// Runs synchronously before the shared automatic theme script and stylesheet.
if (typeof document !== 'undefined') {
  const classes = document.documentElement.classList;
  if (/ZoffFloating|ZoffTray/.test(navigator.userAgent)) {
    classes.add('boot-compact');
  }

  const savedTheme = getThemeClass(document.cookie);
  if (savedTheme) classes.add(savedTheme);
}
