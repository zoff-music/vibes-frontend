import { useURLLocation } from '@kasperrt/smolter/preact';
import type { ColorScheme } from '@vibes/shared';
import portraitDark from '../../assets/night-train/portrait-dark.webp';
import portraitLight from '../../assets/night-train/portrait-light.webp';
import skylineDark from '../../assets/night-train/skyline-dark.webp';
import skylineLight from '../../assets/night-train/skyline-light.webp';

const artwork = [
  { media: '(0px < width < 40rem)', dark: portraitDark, light: portraitLight },
  { media: '(min-width: 40rem)', dark: skylineDark, light: skylineLight },
];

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
