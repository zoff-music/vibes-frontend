import { Link, useRootData } from '@kasperrt/smolter/preact';
import {
  Document,
  Links,
  Meta,
  Scripts,
  ScrollRestoration,
} from '@kasperrt/smolter/preact/document';
import { classNames } from '@vibes/shared';
import {
  FontPreloads,
  InitialThemeData,
  MotionProvider,
  NavigationLinkContext,
  publicAssetUrl,
  ThemeScript,
} from '@vibes/ui/web';
import { type ReactNode, useState } from 'preact/compat';
import { App } from './App';
import type { loader, RootLoaderData } from './root/loader';

interface LayoutProps {
  children: ReactNode;
}

export { links } from './root/links';
export type { RootLoaderData } from './root/loader';
export { adminMeta as meta } from './root/meta';

export function Layout({ children }: LayoutProps) {
  const loaderData = useRootData<typeof loader>() as RootLoaderData | undefined;
  const themeId = loaderData?.theme ?? 'auto';
  // Nonce is only relevant for the initial document; keep it stable across client navigations.
  const [cspNonce] = useState(() => loaderData?.cspNonce);
  const themeClass =
    themeId === 'dark' ? 'dark' : themeId === 'light' ? 'theme-light' : '';

  return (
    <Document
      lang="en"
      className={classNames(themeClass, 'page-transitions')}
      data-debug={loaderData?.debug === true}
    >
      <head>
        <meta charSet="UTF-8" />
        <ThemeScript {...(cspNonce && { nonce: cspNonce })} />
        <FontPreloads />
        <link
          rel="icon"
          type="image/png"
          href={publicAssetUrl('favicon-96x96.png?v=fbc512457f')}
          sizes="96x96"
        />
        <link
          rel="icon"
          type="image/svg+xml"
          href={publicAssetUrl('favicon.svg?v=efbf642437')}
        />
        <link
          rel="shortcut icon"
          href={publicAssetUrl('favicon.ico?v=2af9b1d1b1')}
        />
        <link
          rel="apple-touch-icon"
          sizes="180x180"
          href={publicAssetUrl('apple-touch-icon.png?v=f4f6e5b6b2')}
        />
        <link rel="manifest" href="/site.webmanifest" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <Meta />
        <Links />
      </head>
      <body>
        <div id="root">
          <MotionProvider>{children}</MotionProvider>
        </div>
        <InitialThemeData themeId={themeId} />
        <ScrollRestoration nonce={cspNonce} />
        <Scripts nonce={cspNonce} />
      </body>
    </Document>
  );
}

export default function Root() {
  return (
    <NavigationLinkContext.Provider value={Link}>
      <App />
    </NavigationLinkContext.Provider>
  );
}

export { ErrorBoundary } from './root/ErrorBoundary';
