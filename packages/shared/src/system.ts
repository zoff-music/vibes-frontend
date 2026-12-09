// Dependency-free so the Node server can import it for prerender variants.

export type System = 'mac' | 'windows' | 'linux' | 'ios' | 'android' | 'other';

export const systems: System[] = [
  'mac',
  'windows',
  'linux',
  'ios',
  'android',
  'other',
];

/** A representative User-Agent per system, used to prerender each variant. */
export const systemUserAgents: Record<System, string> = {
  mac: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15',
  windows:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  linux:
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  ios: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
  android:
    'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
  other: '',
};

/**
 * Detects the visitor's operating system from the User-Agent and, when sent,
 * the `Sec-CH-UA-Platform` client hint. iPadOS reports a Mac User-Agent; the
 * browser refines that case with touch support.
 */
export function detectSystem(userAgent: string, platformHint = ''): System {
  const ua = userAgent.toLowerCase();
  const hint = platformHint.replaceAll('"', '').trim().toLowerCase();

  if (/iphone|ipad|ipod/.test(ua) || hint === 'ios') return 'ios';
  if (ua.includes('android') || hint === 'android') return 'android';
  if (ua.includes('cros') || hint === 'chrome os') return 'other';
  if (hint === 'macos' || ua.includes('macintosh')) return 'mac';
  if (hint === 'windows' || ua.includes('windows')) return 'windows';
  if (hint === 'linux' || ua.includes('linux') || ua.includes('x11')) {
    return 'linux';
  }

  return 'other';
}
