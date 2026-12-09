import type { IconProps } from '@vibes/ui/web';
import type { System } from '../utils/downloads';

// Pixel glyphs on Zoff's 24-unit icon grid, so platforms read at a glance
// without importing third-party logos.
const paths: Record<System, string> = {
  mac: 'M12 2h2v1h2v2h-2v1h-2zM5 6h6v2h2V6h6v2h2v2h-3v4h3v4h-2v2h-2v2h-3v-2h-4v2H7v-2H5v-2H3V8h2z',
  windows: 'M3 3h8v8H3zm10 0h8v8h-8zM3 13h8v8H3zm10 0h8v8h-8z',
  linux:
    'M9 2h6v2h2v5h1v3h2v6h-1v2h1v2H4v-2h1v-2H4v-6h2V9h1V4h2zm1 3v2h1V5zm3 0v2h1V5zm-2 3v1h2V8zm-2 3v8h6v-8z',
  ios: 'M8 1h8v2h2v18h-2v2H8v-2H6V3h2zm0 4v14h8V5zm3 15h2v1h-2z',
  android: 'M8 1h8v2h2v18h-2v2H8v-2H6V3h2zm0 4v14h8V5zm3 15h2v1h-2z',
  other: 'M2 3h20v14h-8v2h3v2H7v-2h3v-2H2zm2 2v10h16V5z',
};

interface SystemIconProps extends IconProps {
  system: System;
}

export function SystemIcon({ system, ...props }: SystemIconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path fillRule="evenodd" d={paths[system]} />
    </svg>
  );
}
