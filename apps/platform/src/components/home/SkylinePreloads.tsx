import { useURLLocation } from '@kasperrt/smolter/preact';
import type { ColorScheme } from '@vibes/shared';
import { landscape, portrait } from '../../constants/skyline';

const artwork = [portrait, landscape];

interface SkylinePreloadsProps {
  theme: ColorScheme;
}

// Discover the largest image before the inline stylesheet. Only the matching
// size and colour can be fetched, including on first visits without a cookie.
export function SkylinePreloads({ theme }: SkylinePreloadsProps) {
  const { pathname } = useURLLocation();
  if (pathname !== '/') return null;
  const schemes = theme === 'auto' ? (['light', 'dark'] as const) : [theme];
  return artwork.map((size) =>
    schemes.map((scheme) => (
      <link
        key={size[scheme]}
        rel="preload"
        as="image"
        href={size[scheme]}
        media={
          theme === 'auto'
            ? `${size.media} and (prefers-color-scheme: ${scheme})`
            : size.media
        }
        fetchPriority="high"
      />
    )),
  );
}
