import { safeWrap, usePlaybackStore } from '@vibes/shared';
import { useEffect } from 'preact/compat';
import { useDesktopUiStore } from '../../stores/desktopUiStore';
import { dominantArtworkHue } from '../../utils/artworkPalette';

const fadeDurationMs = 800;

function clearPalette() {
  const root = document.documentElement;
  delete root.dataset.artworkPalette;
  root.style.removeProperty('--cover-hue');
}

export function useArtworkPalette() {
  const enabled = useDesktopUiStore((state) => state.matchCoverColor);
  const source = usePlaybackStore(
    (state) => enabled && state.currentPlaylistItem?.thumbnailUrl,
  );

  useEffect(() => clearPalette, []);

  useEffect(() => {
    if (!source) {
      clearPalette();
      return;
    }
    let frame = 0;
    const root = document.documentElement;
    let pending: HTMLImageElement | null = null;
    const releaseImage = () => {
      if (!pending) return;
      pending.onload = null;
      pending.onerror = null;
      if (!pending.complete) pending.removeAttribute('src');
      pending = null;
    };

    const sample = () => {
      const image = pending;
      if (!image) return;
      // Don't keep a second full-resolution cover for the life of a track.
      releaseImage();
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 32;
      const context = canvas.getContext('2d');
      if (!context) return clearPalette();
      const [, hue] = safeWrap(() => {
        context.drawImage(image, 0, 0, 32, 32);
        return dominantArtworkHue(context.getImageData(0, 0, 32, 32).data);
      });
      if (typeof hue !== 'number') return clearPalette();

      const previous = root.style.getPropertyValue('--cover-hue');
      const startHue = Number(previous);
      const delta = ((hue - startHue + 540) % 360) - 180;
      const setHue = (value: number) =>
        root.style.setProperty('--cover-hue', String(value));
      root.dataset.artworkPalette = '';
      if (
        !previous ||
        !delta ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ) {
        setHue(hue);
        return;
      }

      const started = performance.now();
      const fade = (now: number) => {
        const progress = Math.min(
          1,
          Math.max(0, (now - started) / fadeDurationMs),
        );
        const eased = progress * progress * (3 - 2 * progress);
        setHue(progress === 1 ? hue : (startHue + delta * eased + 360) % 360);
        if (progress < 1) frame = requestAnimationFrame(fade);
      };
      frame = requestAnimationFrame(fade);
    };
    // A minimized room can change tracks many times. Only sample the latest
    // cover when the window comes back.
    const load = () => {
      if (document.hidden) return;
      document.removeEventListener('visibilitychange', load);
      pending = new Image();
      pending.crossOrigin = 'anonymous';
      pending.onerror = () => {
        releaseImage();
        clearPalette();
      };
      pending.onload = sample;
      pending.src = source;
    };
    if (document.hidden) document.addEventListener('visibilitychange', load);
    else load();
    return () => {
      document.removeEventListener('visibilitychange', load);
      releaseImage();
      cancelAnimationFrame(frame);
    };
  }, [source]);
}
