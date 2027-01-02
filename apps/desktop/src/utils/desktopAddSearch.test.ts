import { describe, expect, it } from 'vitest';
import {
  defaultAddTab,
  resolveRoomProviders,
  searchProviderForTab,
} from './desktopAddSearch';

describe('resolveRoomProviders', () => {
  it('enables both YouTube and SoundCloud for mixed Music rooms', () => {
    const resolved = resolveRoomProviders(
      'MUSIC',
      ['youtube', 'soundcloud'],
      ['youtube', 'soundcloud'],
    );
    expect(resolved.available).toEqual(['youtube', 'soundcloud']);
    expect(resolved.enabled).toEqual(['youtube', 'soundcloud']);
    expect(resolved.disabled).toEqual([]);
  });

  it('tracks SoundCloud as disabled when turned off in a Music room', () => {
    const resolved = resolveRoomProviders(
      'MUSIC',
      ['youtube', 'soundcloud'],
      ['youtube'],
    );
    expect(resolved.available).toEqual(['youtube', 'soundcloud']);
    expect(resolved.enabled).toEqual(['youtube']);
    expect(resolved.disabled).toEqual(['soundcloud']);
  });

  it('never exposes SoundCloud for Watch rooms', () => {
    const resolved = resolveRoomProviders(
      'WATCH',
      ['youtube', 'soundcloud'],
      ['youtube', 'soundcloud'],
    );
    expect(resolved.available).toEqual(['youtube']);
    expect(resolved.enabled).toEqual(['youtube']);
    expect(resolved.disabled).toEqual([]);
  });
});

describe('defaultAddTab and searchProviderForTab', () => {
  it('defaults to the first enabled provider and searches only the active tab', () => {
    expect(defaultAddTab(['youtube', 'soundcloud'])).toBe('youtube');
    expect(defaultAddTab(['soundcloud'])).toBe('soundcloud');
    expect(searchProviderForTab('youtube', ['youtube', 'soundcloud'])).toBe(
      'youtube',
    );
    expect(searchProviderForTab('soundcloud', ['youtube', 'soundcloud'])).toBe(
      'soundcloud',
    );
  });

  it('returns null for disabled providers and tool tabs', () => {
    expect(searchProviderForTab('soundcloud', ['youtube'])).toBeNull();
    expect(searchProviderForTab('link', ['youtube', 'soundcloud'])).toBeNull();
    expect(searchProviderForTab('ai', ['youtube', 'soundcloud'])).toBeNull();
  });
});

describe('room source restrictions', () => {
  it('defaults to SoundCloud when YouTube is disabled', () => {
    const providers = resolveRoomProviders(
      'MUSIC',
      ['youtube', 'soundcloud'],
      ['soundcloud'],
    );
    expect(providers.disabled).toEqual(['youtube']);
    expect(defaultAddTab(providers.enabled)).toBe('soundcloud');
    expect(searchProviderForTab('youtube', providers.enabled)).toBeNull();
  });

  it('does not fall back to YouTube when no source is enabled or supported', () => {
    for (const providers of [
      resolveRoomProviders('WATCH', ['youtube', 'soundcloud'], ['soundcloud']),
      resolveRoomProviders('MUSIC', ['youtube', 'soundcloud'], []),
      resolveRoomProviders('MUSIC', [], ['youtube']),
    ]) {
      expect(providers.enabled).toEqual([]);
      expect(defaultAddTab(providers.enabled)).toBe('link');
      expect(searchProviderForTab('youtube', providers.enabled)).toBeNull();
      expect(searchProviderForTab('soundcloud', providers.enabled)).toBeNull();
    }
  });
});
