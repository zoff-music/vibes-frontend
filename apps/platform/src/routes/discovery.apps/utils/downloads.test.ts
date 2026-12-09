import { describe, expect, it } from 'vitest';
import { downloadUrl, orderedDownloads } from './downloads';

describe('orderedDownloads', () => {
  it('lists Intel first on Intel Macs', () => {
    expect(orderedDownloads('mac', true)[0]?.name).toBe('Apple Silicon');
    expect(orderedDownloads('mac', false)[0]?.name).toBe('Intel');
    expect(orderedDownloads('windows', false)[0]?.name).toBe('x64');
  });
});

describe('downloadUrl', () => {
  it('links the published version, never a stable name a cache may hold', () => {
    expect(downloadUrl('0.0.1', 'Zoff-macOS-Apple-Silicon.dmg')).toBe(
      'https://assets.zoff.me/desktop/v0.0.1/Zoff-macOS-Apple-Silicon.dmg',
    );
  });
});
