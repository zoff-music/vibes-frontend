import { describe, expect, it } from 'vitest';
import { orderedDownloads } from './downloads';

describe('orderedDownloads', () => {
  it('lists Intel first on Intel Macs', () => {
    expect(orderedDownloads('mac', true)[0]?.name).toBe('Apple Silicon');
    expect(orderedDownloads('mac', false)[0]?.name).toBe('Intel');
    expect(orderedDownloads('windows', false)[0]?.name).toBe('x64');
  });
});
