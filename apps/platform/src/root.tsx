import { useRootData, useRouteError } from '@kasperrt/smolter/preact';
import {
  Document,
  Links,
  Meta,
  ScrollRestoration,
} from '@kasperrt/smolter/preact/document';
import { classNames } from '@vibes/shared';
import {
  ArtworkRevealScript,
  FontPreloads,
  InitialThemeData,
  MotionProvider,
  publicAssetUrl,
  ThemeScript,
  useInitialControlPaint,
} from '@vibes/ui/web';
import { type ReactNode, useState } from 'preact/compat';
import { App } from './App';
import { isStaleRouteError } from './components/errors/recovery';
import { SkylinePreloads } from './components/home/SkylinePreloads';
import stylesUrl from './index.css?url';
import { ClientScripts } from './root/ClientScripts';
import { CriticalStyles } from './root/CriticalStyles';
import { ErrorBoundary } from './root/ErrorBoundary';
import { loader, type RootLoaderData } from './root/loader';
import { embedBasePath } from './utils/platformPaths';

export type { RootLoaderData } from './root/loader';

export { meta } from './root/meta';

export { shouldRevalidate } from './root/shouldRevalidate';

interface Props {
  children: ReactNode;
}

export function Layout({ children }: Props) {
  useInitialControlPaint();

  const loaderData = useRootData<typeof loader>() as RootLoaderData | undefined;
  const themeId = loaderData?.theme ?? 'auto';
  // Nonce is only relevant for the initial document; keep it stable across client navigations.
  const [cspNonce] = useState(() => loaderData?.cspNonce);
  const themeClass =
    themeId === 'dark' ? 'dark' : themeId === 'light' ? 'theme-light' : '';

  return (
    <Document
      lang="en"
      {...(embedBasePath !== '/embed' && { 'data-embed-base': embedBasePath })}
      data-debug={loaderData?.debug === true}
      // WKWebView allows unmuted autoplay, so desktop never waits for a gesture.
      {...(loaderData?.desktop && { 'data-playback-gesture-unlocked': 'true' })}
      className={classNames(
        themeClass,
        'initial-control-paint page-transitions motion-safe:scroll-smooth',
      )}
    >
      <head>
        <meta charSet="UTF-8" />
        <ThemeScript {...(cspNonce && { nonce: cspNonce })} />
        <ArtworkRevealScript {...(cspNonce && { nonce: cspNonce })} />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <meta name="apple-itunes-app" content="app-id=6799954460" />
        <SkylinePreloads theme={themeId} />
        <FontPreloads />

        <link rel="preload" href={stylesUrl} as="style" fetchPriority="high" />
        {loaderData?.criticalCss && (
          <CriticalStyles
            href={stylesUrl}
            {...(cspNonce && { nonce: cspNonce })}
          />
        )}
        {!loaderData?.criticalCss && <link rel="stylesheet" href={stylesUrl} />}
        <link rel="describedby" href="/llms.txt" type="text/plain" />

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
        <Meta />
        <Links />
      </head>
      <body>
        <div id="root">
          <MotionProvider>{children}</MotionProvider>
        </div>
        <InitialThemeData themeId={themeId} />
        <ScrollRestoration nonce={cspNonce} />
        <ClientScripts {...(cspNonce && { nonce: cspNonce })} />
      </body>
    </Document>
  );
}

export default function Root() {
  const error = useRouteError();

  // A lazy route cannot render its own boundary when its chunk is missing.
  if (error instanceof Error && isStaleRouteError(error)) {
    return <ErrorBoundary />;
  }

  return <App />;
}

export { ErrorBoundary } from './root/ErrorBoundary';
