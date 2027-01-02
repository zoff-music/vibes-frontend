import { createHash, randomInt } from 'node:crypto';

// Only the group is persistent. Each run can put a different five groups
// in A without changing the browser's group or sharing a visitor identifier.
export function splitAudience(run: string) {
  const seed = createHash('sha256').update(`zoff:groups:v1:${run}`).digest();
  const score = (group: number) => seed.readUIntBE((group - 1) * 3, 3);
  const order = Array.from({ length: 10 }, (_, i) => i + 1).sort(
    (left, right) => score(left) - score(right),
  );
  return (request: Request, previous?: 'a' | 'b') => {
    const headers = new Headers({ 'Cache-Control': 'private, no-store' });
    if (
      request.headers.get('DNT') === '1' ||
      request.headers.get('Sec-GPC') === '1' ||
      /ZoffDesktop/.test(request.headers.get('user-agent') ?? '')
    ) {
      return { bucket: '' as const, headers };
    }

    const saved = request.headers
      .get('cookie')
      ?.match(/(?:^|;\s*)__Host-zoff_group=(10|[1-9])(?:;|$)/)?.[1];
    let rank = order.indexOf(Number(saved));
    if (rank < 0) {
      // Migrate an earlier two-way split without moving its audience.
      rank = previous
        ? randomInt(5) + (previous === 'b' ? 5 : 0)
        : randomInt(10);
      headers.set(
        'Set-Cookie',
        `__Host-zoff_group=${order[rank]}; Path=/; Max-Age=15552000; HttpOnly; SameSite=Lax; Secure`,
      );
    }
    const bucket = rank < 5 ? ('a' as const) : ('b' as const);
    return { bucket, headers };
  };
}
