import { describe, expect, it } from 'vitest';
import { externalLink } from './links';

const base = 'http://localhost:3018/memes';

describe('externalLink', () => {
  it('sends web and mail links outside Zoff to the browser', () => {
    expect(externalLink('https://zoff.me/faq', base)?.href).toBe(
      'https://zoff.me/faq',
    );
    expect(
      externalLink(new URL('https://www.youtube.com/watch?v=abc'), base)?.href,
    ).toBe('https://www.youtube.com/watch?v=abc');
    expect(externalLink('mailto:hello@example.com', base)?.protocol).toBe(
      'mailto:',
    );
  });

  it('keeps Zoff routes and other schemes in the app', () => {
    expect(externalLink('/library', base)).toBeNull();
    expect(externalLink('http://localhost:3018/rooms/create', base)).toBeNull();
    expect(externalLink('#queue', base)).toBeNull();
    expect(externalLink('javascript:alert(1)', base)).toBeNull();
    expect(externalLink('file:///etc/hosts', base)).toBeNull();
    expect(externalLink(undefined, base)).toBeNull();
  });
});
