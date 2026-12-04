import '@vibes/tailwind/styles.css';
import { expect, it, vi } from 'vitest';
import { playerViewTransition } from './routeTransition';

it('docks and restores the video in time with a single circle', async ({
  onTestFinished,
}) => {
  const root = document.documentElement;
  const frame = document.createElement('div');
  const video = document.createElement('div');
  video.dataset.playerViewport = '';
  video.className = 'size-40';
  frame.dataset.minimized = 'false';
  frame.append(video);
  document.body.append(frame);
  root.classList.add('page-transitions');
  const capture = vi.spyOn(document, 'startViewTransition');
  onTestFinished(() => {
    capture.mockRestore();
    frame.remove();
    root.classList.remove('page-transitions');
  });

  const room = new URL('/fixture', location.href).href;
  const home = new URL('/', location.href).href;
  for (const docking of [true, false]) {
    playerViewTransition(
      () => {
        frame.dataset.minimized = String(docking);
        video.className = docking ? 'size-20' : 'size-40';
      },
      { url: docking ? room : home, loaded: true, params: {}, state: 'idle' },
      { url: docking ? home : room, params: {}, state: 'loading' },
    );
    const transition = capture.mock.results.at(-1)?.value;
    expect(transition).toBeDefined();
    await transition?.ready;
    const animations = document.getAnimations();
    const wipes = animations.filter(
      (animation) =>
        animation instanceof CSSAnimation &&
        ['room-reveal', 'player-reveal'].includes(animation.animationName),
    );
    expect(wipes).toHaveLength(1);
    const wipe = wipes[0];
    const surface = animations.find(
      ({ effect }) =>
        effect instanceof KeyframeEffect &&
        effect.pseudoElement === '::view-transition-group(room-video)',
    );
    expect(surface).toBeDefined();
    expect(surface?.startTime).toBe(wipe?.startTime);
    const usesOutgoing =
      docking &&
      CSS.supports(
        'clip-path',
        'shape(from 0 0, arc by 0 24px of 12px cw, close)',
      );
    const mask = getComputedStyle(
      root,
      usesOutgoing
        ? '::view-transition-old(root)'
        : '::view-transition-new(root)',
    );
    const player = getComputedStyle(
      root,
      '::view-transition-group(room-video)',
    );
    expect(mask.animationName).toBe(
      usesOutgoing ? 'player-reveal' : 'room-reveal',
    );
    expect(player.animationDuration).toBe(mask.animationDuration);
    expect(player.animationTimingFunction).toBe(mask.animationTimingFunction);
    await transition?.finished;
  }
});
