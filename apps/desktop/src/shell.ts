export interface ShellAssets {
  /** `<script type="module">` and `modulepreload` tags from Vite's client document. */
  headTags: string[];
  stylesheet: string;
  font?: string;
  themeScript: string;
  /** The native tray only needs the pre-rendered controls and stylesheet. */
  tray?: string;
}

// Applies the saved theme before the first paint, matching the server's
// cookie-based class. Floating and tray windows get compact skeletons.
const bootScript = `(function(){var d=document.documentElement,u=navigator.userAgent;if(/ZoffFloating|ZoffTray/.test(u))d.classList.add('boot-compact');var m=document.cookie.match(/(?:^|; )preferences=([^;]*)/);if(!m)return;try{var p=JSON.parse(atob(decodeURIComponent(m[1]).replace(/^"|"$/g,'').replace(/-/g,'+').replace(/_/g,'/')));if(p.theme==='dark')d.classList.add('dark');else if(p.theme==='light')d.classList.add('theme-light')}catch(e){}})();`;

// Reveal artwork once it loads, as the server-rendered document does.
const artworkScript =
  "document.addEventListener('load',e=>{const i=e.target,s=i.previousElementSibling;i.dataset?.artwork!=null&&i.naturalWidth&&!(s&&i.currentSrc==s.srcset&&i.naturalWidth==120&&i.naturalHeight==90)&&i.classList.remove('opacity-0')},1)";

// Until the client renders (a moment after the document parses), the empty
// root paints the window's surfaces in the app's theme tokens: the sidebar
// panel and the toolbar edge. It is a background, not a layer, so nothing has
// to be removed and nothing stands in for content.
const bootStyles = `#root:empty{position:fixed;inset:0;background:linear-gradient(var(--theme-border,rgba(112,72,140,.25)),var(--theme-border,rgba(112,72,140,.25))) 14.5rem 3.25rem/100% 1px no-repeat,linear-gradient(90deg,var(--theme-bg-surface,#1e1330) 14.5rem,var(--theme-border,rgba(112,72,140,.25)) 14.5rem calc(14.5rem + 1px),transparent calc(14.5rem + 1px))}html.boot-compact #root:empty{background:none}`;

/**
 * The desktop app's document: Platform's client entry without server
 * rendering. `data-shell="desktop"` makes the client boot without hydration.
 */
export function createShellDocument(assets: ShellAssets): string {
  const tray = assets.tray;
  return [
    '<!doctype html>',
    tray
      ? '<html lang="en" data-shell="desktop">'
      : '<html lang="en" class="initial-control-paint page-transitions motion-safe:scroll-smooth" data-shell="desktop" data-playback-gesture-unlocked="true">',
    '<head>',
    '<meta charset="UTF-8" />',
    '<meta name="viewport" content="width=device-width, initial-scale=1.0" />',
    '<title>Zoff</title>',
    `<script>${bootScript}</script>`,
    `<script>${assets.themeScript.trim()}</script>`,
    ...(tray ? [] : [`<script>${artworkScript}</script>`]),
    ...(assets.font
      ? [
          `<link rel="preload" href="${assets.font}" as="font" type="font/woff2" crossorigin="anonymous" />`,
        ]
      : []),
    `<link rel="stylesheet" href="${assets.stylesheet}" />`,
    ...(tray ? [] : [`<style>${bootStyles}</style>`, ...assets.headTags]),
    '</head>',
    '<body>',
    tray ?? '<div id="root"></div>',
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
