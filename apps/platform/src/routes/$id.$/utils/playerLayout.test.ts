import { describe, expect, it } from 'vitest';
import {
  playerLayout,
  playerStageClass,
  playerSurfaceClass,
  playerViewportClass,
} from './playerLayout';

describe('playerLayout', () => {
  it('selects the matching layout for desktop, mini, pip, floating, and web', () => {
    expect(
      playerLayout({
        desktop: true,
        minimized: false,
        pip: false,
        floating: false,
      }),
    ).toBe('desktop');
    expect(
      playerLayout({
        desktop: true,
        minimized: true,
        pip: false,
        floating: false,
      }),
    ).toBe('desktop-mini');
    expect(
      playerLayout({
        desktop: true,
        minimized: false,
        pip: true,
        floating: false,
      }),
    ).toBe('desktop-pip');
    expect(
      playerLayout({
        desktop: true,
        minimized: false,
        pip: false,
        floating: true,
      }),
    ).toBe('floating');
    expect(
      playerLayout({
        desktop: false,
        minimized: true,
        pip: false,
        floating: false,
      }),
    ).toBe('web-mini');
  });

  it('keeps surface and stage display stable across desktop transitions so iframes do not reload', () => {
    expect(playerSurfaceClass.desktop).toBe('contents');
    expect(playerSurfaceClass['desktop-mini']).toBe('contents');
    expect(playerSurfaceClass['desktop-pip']).toBe('contents');

    expect(playerStageClass.desktop).not.toContain('contents');
    expect(playerStageClass['desktop-mini']).not.toContain('contents');
    expect(playerStageClass['desktop-pip']).not.toContain('contents');

    expect(playerViewportClass['desktop-mini']).toContain('min-h-video-min');
  });
});
