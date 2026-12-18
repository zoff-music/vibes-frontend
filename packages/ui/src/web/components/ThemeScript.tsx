/// <reference path="../../shared/assets.d.ts" />
import type { ThemeId } from '@vibes/shared/themeStore';
import themeScript from '../theme-init.js?raw';

interface ThemeScriptProps {
  nonce?: string;
}

export function ThemeScript({ nonce }: ThemeScriptProps) {
  // Resolve automatic mode, including Tailwind dark variants, before styles paint without a blocking round trip.
  // theme-init.js is inlined verbatim, so keep comments here rather than in that file.
  return (
    <script
      {...(nonce && { nonce })}
      // biome-ignore lint/security/noDangerouslySetInnerHtml: static, build-owned theme bootstrap; never user content
      dangerouslySetInnerHTML={{ __html: themeScript }}
    />
  );
}

interface InitialThemeDataProps {
  theme: ThemeId;
}

export function InitialThemeData({ theme }: InitialThemeDataProps) {
  // The resolved dark class alone cannot distinguish Auto from a fixed choice.
  // Script text uses raw JSON, so escape '<' without encoding quotes as HTML.
  const json = JSON.stringify({ theme }).replaceAll('<', '\u003c');

  return (
    <script
      id="ssr-data"
      type="application/json"
      // biome-ignore lint/security/noDangerouslySetInnerHtml: only the theme enum is serialized, with script delimiters escaped above.
      dangerouslySetInnerHTML={{ __html: json }}
    />
  );
}
