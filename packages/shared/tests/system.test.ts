import { describe, expect, it } from 'vitest';
import { detectSystem, systems, systemUserAgents } from '../src/system';

const chromebook =
  'Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

describe('detectSystem', () => {
  it('maps every prerender sample back to its own system', () => {
    for (const system of systems) {
      expect(detectSystem(systemUserAgents[system])).toBe(system);
    }
  });

  it('does not offer Linux builds to Chromebooks', () => {
    expect(detectSystem(chromebook)).toBe('other');
  });

  it('uses the platform client hint', () => {
    expect(detectSystem('Mozilla/5.0', '"Windows"')).toBe('windows');
    expect(detectSystem('Mozilla/5.0', '"macOS"')).toBe('mac');
    expect(detectSystem('Mozilla/5.0', '"Chrome OS"')).toBe('other');
  });
});
