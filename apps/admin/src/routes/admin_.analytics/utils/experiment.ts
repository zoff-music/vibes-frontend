export const metrics = [
  {
    name: 'Room creation',
    value: 'created',
    base: 'visits',
    unit: 'setup visits',
  },
  {
    name: 'Form submission',
    value: 'submitted',
    base: 'visits',
    unit: 'setup visits',
  },
  {
    name: 'Button reach',
    value: 'impressions',
    base: 'views',
    unit: 'setup views',
  },
  {
    name: 'Click-through',
    value: 'clicked',
    base: 'impressions',
    unit: 'button impressions',
  },
] as const;

export interface Estimate {
  low: number;
  point: number;
  high: number;
}

// Wilson score limits remain informative even for zero successes.
export function estimate(successes: number, n: number) {
  if (!n) return null;
  const z = 1.96;
  const p = successes / n;
  const center = p + (z * z) / (2 * n);
  const radius = z * Math.sqrt((p * (1 - p) + (z * z) / (4 * n)) / n);
  const scale = 1 + (z * z) / n;
  return {
    low: Math.max(0, (center - radius) / scale),
    point: p,
    high: Math.min(1, (center + radius) / scale),
  };
}

// Newcombe's hybrid score interval for B minus A. The independent-sample
// assumption is approximate here because browsers can make repeat visits.
export function difference(a: Estimate | null, b: Estimate | null) {
  if (!a || !b) return null;
  const point = b.point - a.point;
  return {
    point,
    low: point - Math.hypot(b.point - b.low, a.high - a.point),
    high: point + Math.hypot(b.high - b.point, a.point - a.low),
  };
}

export function points(value: number) {
  const rounded = Number((value * 100).toFixed(1));
  return `${rounded > 0 ? '+' : ''}${rounded}`;
}
