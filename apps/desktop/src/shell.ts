export interface DesktopFragments {
  artwork: string;
  theme: string;
  tray: string;
}

export interface ShellAssets {
  /** `<script type="module">` and `modulepreload` tags from Vite's client document. */
  headTags: string[];
  stylesheet: string;
  font?: string;
  bootScript: string;
  fragments: DesktopFragments;
  /** The native tray only needs the pre-rendered controls and stylesheet. */
  tray?: boolean;
}

/**
 * The desktop app's document: Platform's client entry without server
 * rendering. `data-shell="desktop"` makes the client boot without hydration.
 */
export function createShellDocument(assets: ShellAssets): string {
  const { tray, fragments } = assets;
  return [
    '<!doctype html>',
    tray
      ? '<html lang="en" data-shell="desktop">'
      : '<html lang="en" class="initial-control-paint page-transitions motion-safe:scroll-smooth" data-shell="desktop" data-playback-gesture-unlocked="true">',
    '<head>',
    '<meta charset="UTF-8" />',
    '<meta name="viewport" content="width=device-width, initial-scale=1.0" />',
    '<title>Zoff</title>',
    `<script>${assets.bootScript.trim()}</script>`,
    fragments.theme,
    ...(tray ? [] : [fragments.artwork]),
    ...(assets.font
      ? [
          `<link rel="preload" href="${assets.font}" as="font" type="font/woff2" crossorigin="anonymous" />`,
        ]
      : []),
    `<link rel="stylesheet" href="${assets.stylesheet}" />`,
    ...(tray ? [] : assets.headTags),
    '</head>',
    '<body>',
    tray ? fragments.tray : '<div id="root"></div>',
    '</body>',
    '</html>',
    '',
  ].join('\n');
}

/** Pull the entry script and module preloads out of Vite's client document. */
export function readHeadTags(html: string): string[] {
  return [
    ...html.matchAll(
      /<(?:script type="module"[^>]*><\/script>|link rel="modulepreload"[^>]*>)/g,
    ),
  ].map((match) => match[0]);
}
