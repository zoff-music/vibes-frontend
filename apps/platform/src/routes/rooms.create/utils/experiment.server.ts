import { randomInt } from 'node:crypto';

// A shared A/B value, not an identifier. Keep the assignment out of the URL,
// public caches and client code. Version the cookie when changing the test.
export function roomStartExperiment(request: Request) {
  const headers = new Headers({ 'Cache-Control': 'private, no-store' });
  if (
    request.headers.get('DNT') === '1' ||
    request.headers.get('Sec-GPC') === '1' ||
    /ZoffDesktop/.test(request.headers.get('user-agent') ?? '')
  ) {
    return { variant: '' as const, headers };
  }
  const previous = request.headers
    .get('cookie')
    ?.match(/(?:^|;\s*)zoff_start_v1=(a|b)(?:;|$)/)?.[1];
  const bucket = previous ?? (randomInt(2) === 0 ? 'a' : 'b');
  if (!previous) {
    headers.set(
      'Set-Cookie',
      `zoff_start_v1=${bucket}; Path=/; Max-Age=2592000; HttpOnly; SameSite=Lax; Secure`,
    );
  }
  const variant = bucket === 'a' ? ('control' as const) : ('shortcut' as const);
  return { variant, headers };
}
