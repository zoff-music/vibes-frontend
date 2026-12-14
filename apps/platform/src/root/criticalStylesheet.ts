import { safeWrap } from '@vibes/shared/wrap';

// Give hydration-only UI its styles on normal loads, but never leave the
// server-rendered controls inert behind a stalled network request.
const maxStylesheetWaitMs = 1000;

export async function waitForCriticalStylesheet() {
  const stylesheet = document.querySelector<HTMLLinkElement>(
    'link[data-critical-stylesheet]',
  );
  if (!stylesheet) return;

  // WebKit can expose an empty sheet even after an explicit load error.
  const failed = () => stylesheet.dataset.criticalStylesheet === 'error';
  if (!stylesheet.sheet && !failed()) {
    await new Promise<void>((resolve) => {
      const finish = () => {
        window.clearTimeout(timeout);
        stylesheet.removeEventListener('load', finish);
        stylesheet.removeEventListener('error', finish);
        resolve();
      };
      const timeout = window.setTimeout(finish, maxStylesheetWaitMs);
      stylesheet.addEventListener('load', finish);
      stylesheet.addEventListener('error', finish);
    });
  }

  if (stylesheet.sheet && !failed()) return;

  // The app also serves these hashed assets. Retry once on this origin
  // without holding up hydration or replacing the inline first-paint rules.
  const [, url] = safeWrap(() => new URL(stylesheet.href));
  if (
    url &&
    url.origin !== location.origin &&
    url.pathname.startsWith('/assets/')
  ) {
    stylesheet.href = url.pathname;
  }
  stylesheet.media = 'all';
}
