import {
  type Measurement,
  type MeasurementVisit,
  visitSchema,
} from '@vibes/models';
import { safeWrap } from '@vibes/shared/wrap';
import { safeParse } from 'valibot';
import { enrollmentKey } from './enrollment';

const visitKey = 'zoff.visit';
let memoryVisit: MeasurementVisit | undefined;

function source(): Measurement['source'] {
  const [, referrer] = safeWrap(() => new URL(document.referrer));
  if (!referrer) return 'direct';
  const host = referrer.hostname;
  if (host === location.hostname) return 'internal';
  if (/^(www\.)?google\.[a-z]{2,3}(\.[a-z]{2})?$/.test(host)) return 'google';
  if (
    /(^|\.)(bing\.com|duckduckgo\.com|search\.yahoo\.com|ecosia\.org|brave\.com)$/.test(
      host,
    )
  )
    return 'search';
  return 'referral';
}

export function visit(page: Measurement['page']) {
  const now = Date.now();
  if (memoryVisit && memoryVisit.expires > now) return memoryVisit;
  const [, stored] = safeWrap((): unknown =>
    JSON.parse(sessionStorage.getItem(visitKey) ?? 'null'),
  );
  const parsed = safeParse(visitSchema, stored);
  if (
    parsed.success &&
    parsed.output.expires > now &&
    parsed.output.expires <= now + 1800000
  ) {
    memoryVisit = parsed.output;
    return memoryVisit;
  }
  memoryVisit = {
    visitId: crypto.randomUUID(),
    entry: page,
    source: source(),
    device: innerWidth < 768 ? 'narrow' : 'wide',
    expires: now + 1800000,
  };
  safeWrap(() => {
    sessionStorage.removeItem(enrollmentKey);
    sessionStorage.setItem(visitKey, JSON.stringify(memoryVisit));
  });
  return memoryVisit;
}
