import { classNames } from '@vibes/shared';

// Pixel glyphs drawn on the same 24-unit grid and 2-unit stroke as the shared
// Zoff icon set, so the desktop chrome never mixes icon families.
const ring =
  'M8 2h8v2h3v3h3v10h-3v3h-3v2H8v-2H5v-3H2V7h3V4h3zM9 4v2H6v3H4v6h2v3h3v2h6v-2h3v-3h2V9h-2V6h-3V4z';
const heart =
  'M4 3h6v2h4V3h6v2h2v7h-2v2h-2v2h-2v2h-2v2h-4v-2H8v-2H6v-2H4v-2H2V5h2z';

const paths = {
  discover: `${ring}M14 7h3v3h-1v2h-1v2h-2v1h-2v1H8v-3h1v-2h2v-2h1V8h2z`,
  recent: `${ring}M11 7h2v5h3v2h-5z`,
  favourite: `${heart}M5 5v2H4v4h2v2h2v2h2v2h4v-2h2v-2h2v-2h2V7h-1V5h-4v2H9V5z`,
  favouriteFilled: heart,
  mine: 'M2 5h3v3h3v3h2V5h4v6h2V8h3V5h3v12H2zM4 19h16v3H4z',
  sidebar: 'M2 4h20v16H2zM4 6v12h4V6zm6 0v12h10V6z',
  library: 'M3 4h3v16H3zM9 4h3v16H9zM14 5l3-1 5 15-3 1z',
  inspector: 'M2 4h20v16H2zM4 6v12h10V6zm12 0v12h4V6z',
  music: 'M9 3h11v13h-2v2h-4v-2h-2v-2h2v-2h4V8h-7v10h-2v2H5v-2H3v-2h2v-2h4z',
  watch: 'M2 4h20v13H2zM4 6v9h16V6zm6 2h2v1h2v1h1v1h-1v1h-2v1h-2zM7 19h10v2H7z',
  more: 'M3 10h4v4H3zm7 0h4v4h-4zm7 0h4v4h-4z',
  queue:
    'M3 5h18v2H3zm0 6h12v2H3zm0 6h12v2H3zm14-5h2v2h2v2h-2v2h-2v-2h-2v-2h2z',
  chat: 'M3 4h18v12H9l-4 4v-4H3zM5 6v8h14V6z',
  people: 'M8 4h6v6H8zm2 2v2h2V6zM4 14h14v6H4zm2 2v2h10v-2z',
  keyboard:
    'M2 5h20v14H2zM4 7v10h16V7zm2 2h2v2H6zm4 0h2v2h-2zm4 0h2v2h-2zm4 0h2v2h-2zM7 13h10v2H7z',
  link: 'M9 7H6v2H4v6h2v2h3v-2H6V9h3zm6 0h3v2h2v6h-2v2h-3v-2h3V9h-3zM8 11h8v2H8z',
};

export type LibraryIconName = keyof typeof paths;

interface LibraryIconProps {
  name: LibraryIconName;
  className?: string;
}

export function LibraryIcon({ name, className }: LibraryIconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="currentColor"
      fillRule="evenodd"
      className={classNames('size-4 shrink-0', className)}
    >
      <path d={paths[name]} />
    </svg>
  );
}
