import portraitDark from '../assets/night-train/portrait-dark.webp';
import portraitLight from '../assets/night-train/portrait-light.webp';
import skylineDark from '../assets/night-train/skyline-dark.webp';
import skylineLight from '../assets/night-train/skyline-light.webp';

// The phone's largest paint can reuse the document connection instead of
// waiting for the asset host. Keep Vite's hashed path for both consumers.
function portraitUrl(asset: string) {
  return asset.startsWith('https://') ? new URL(asset).pathname : asset;
}

export const portrait = {
  media: '(0px < width < 40rem)',
  dark: portraitUrl(portraitDark),
  light: portraitUrl(portraitLight),
};

export const landscape = {
  media: '(min-width: 40rem)',
  dark: skylineDark,
  light: skylineLight,
};
