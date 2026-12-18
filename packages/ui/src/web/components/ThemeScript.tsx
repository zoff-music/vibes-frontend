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
  themeId: ThemeId;
}

// Script text must stay raw JSON for the theme store. Only these fixed
// payloads can reach the document, even if the preference came from a cookie.
const initialThemeData = {
  auto: { __html: '{"theme":"auto"}' },
  light: { __html: '{"theme":"light"}' },
  dark: { __html: '{"theme":"dark"}' },
} satisfies Record<ThemeId, { __html: string }>;

export function InitialThemeData({ themeId }: InitialThemeDataProps) {
  return (
    <script
      id="ssr-data"
      type="application/json"
      // biome-ignore lint/security/noDangerouslySetInnerHtml: the only values are the constant JSON strings above.
      dangerouslySetInnerHTML={initialThemeData[themeId]}
    />
  );
}
