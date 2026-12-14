import { useState } from 'preact/hooks';
import activateStylesheet from './activate-stylesheet.js?raw';

interface CriticalStylesProps {
  href: string;
  nonce?: string;
}

export function CriticalStyles({ href, nonce }: CriticalStylesProps) {
  const [css] = useState(() =>
    typeof document === 'undefined'
      ? ''
      : (document.getElementById('critical-css')?.textContent ?? ''),
  );
  // A late stylesheet must also apply after hydration has continued without it.
  const active = typeof document !== 'undefined';

  return (
    <>
      <style id="critical-css" dangerouslySetInnerHTML={{ __html: css }} />
      <link
        rel="stylesheet"
        href={href}
        media={active ? 'all' : 'print'}
        data-critical-stylesheet=""
      />
      {/* Capture both outcomes before the client module starts. The sheet
          property alone cannot distinguish pending and failed requests. */}
      <script
        {...(nonce && { nonce })}
        dangerouslySetInnerHTML={{ __html: activateStylesheet }}
      />
      <noscript>
        <link rel="stylesheet" href={href} />
      </noscript>
    </>
  );
}
