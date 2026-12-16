import daylight from '../assets/night-train/daylight.svg';
import portraitDark from '../assets/night-train/portrait-dark.webp';
import skylineDark from '../assets/night-train/skyline-dark.webp';

// The phone's largest paint can reuse the document connection instead of
// waiting for the asset host. Keep Vite's hashed path for both consumers.
function portraitUrl(asset: string) {
  return asset.startsWith('https://') ? new URL(asset).pathname : asset;
}

// A fragment alone can leave the previous SVG view painted after rotation.
// Give the phone crop its own URL while keeping a single hashed asset.
const phoneSky = portraitUrl(daylight);

export const portrait = {
  media: '(0px < width < 40rem)',
  dark: portraitUrl(portraitDark),
  light: `${phoneSky}${phoneSky.includes('?') ? '&' : '?'}portrait#portrait`,
};

export const landscape = {
  media: '(min-width: 40rem)',
  dark: skylineDark,
  light: daylight,
};
