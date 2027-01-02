import { Link, useRootData } from '@kasperrt/smolter/preact';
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
  NavigationLinkContext,
  ThemeScript,
} from '@vibes/ui/web';
import type { ReactNode } from 'preact/compat';
import { embedBasePath } from '../utils/platformPaths';
import { ClientScripts } from './ClientScripts';
import type { loader } from './compact/loader';

export interface LayoutProps {
  children: ReactNode;
}

interface CompactLayoutProps extends LayoutProps {
  embed?: boolean;
  navigationStyles?: string;
  stylesUrl: string;
}

export function CompactLayout({
  children,
  embed = false,
  navigationStyles,
  stylesUrl,
}: CompactLayoutProps) {
  const data = useRootData<typeof loader>();
  const theme = data?.theme ?? 'auto';
  const themeClass =
    theme === 'dark' ? 'dark' : theme === 'light' ? 'theme-light' : '';
  const canvas = 'h-full overflow-hidden overscroll-none';
  const nonce = data?.cspNonce;

  return (
    <Document
      lang="en"
      data-surface={embed ? 'embed' : 'remote'}
      className={classNames('page-transitions', themeClass, embed && canvas)}
      data-debug={data?.debug === true}
      {...(embedBasePath !== '/embed' && { 'data-embed-base': embedBasePath })}
    >
      <head>
        <meta charSet="UTF-8" />
        {/* Chromium checks the incoming document's opt-in before external CSS is ready. */}
        {navigationStyles && (
          <style {...(nonce && { nonce })}>{navigationStyles}</style>
        )}
        <ThemeScript {...(nonce && { nonce })} />
        {embed && <ArtworkRevealScript {...(nonce && { nonce })} />}
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        {embed && (
          <meta
            name="color-scheme"
            content={theme === 'auto' ? 'light dark' : theme}
          />
        )}
        {!embed && <FontPreloads />}
        <link rel="preload" href={stylesUrl} as="style" fetchPriority="high" />
        <link rel="stylesheet" href={stylesUrl} />
        <Meta />
        <Links />
      </head>
      <body {...(embed && { className: canvas })}>
        <div id="root" {...(embed && { className: canvas })}>
          <NavigationLinkContext.Provider value={Link}>
            {children}
          </NavigationLinkContext.Provider>
        </div>
        {!embed && <InitialThemeData themeId={theme} />}
        {!embed && <ScrollRestoration {...(nonce && { nonce })} />}
        <ClientScripts {...(nonce && { nonce })} />
      </body>
    </Document>
  );
}
