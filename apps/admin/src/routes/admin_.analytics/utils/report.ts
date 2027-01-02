import { type MeasurementGroup, placements } from '@vibes/models';

export const periods = [
  { name: 'Today so far', days: 1, offset: 0 },
  { name: 'Yesterday', days: 1, offset: 1 },
  { name: 'Last 7 days including today', days: 7, offset: 0 },
  { name: 'Last 7 full days', days: 7, offset: 1 },
  { name: 'Previous 7 days', days: 7, offset: 8 },
  { name: 'Last 28 full days', days: 28, offset: 1 },
  { name: 'Previous 28 days', days: 28, offset: 29 },
] as const;

const labels: Record<string, string> = {
  home: 'Home',
  create: 'Room setup',
  faq: 'FAQ',
  explore: 'Explore rooms',
  apps: 'Apps',
  narrow: 'Below 768 px',
  wide: '768 px and up',
  google: 'Google',
  search: 'Other search',
  direct: 'Direct or unknown',
  referral: 'Other sites',
  internal: 'Internal',
  control: 'A · After settings',
  shortcut: 'B · After name',
};

const placementLabels: Record<(typeof placements)[number], string> = {
  primary: 'Primary action',
  steps: 'How it works',
  questions: 'Questions',
  guides: 'More guides',
  rooms: 'Room list',
  submit: 'Start room',
  name: 'Room name',
  dice: 'Name generator',
  password: 'Admin password section',
  settings: 'Playback settings',
  preview: 'Preview',
  downloads: 'Download options',
  secondary: 'In-guide room link',
};

export function label(key: string) {
  return labels[key] ?? key.charAt(0).toUpperCase() + key.slice(1);
}

export function placementLabel(row: MeasurementGroup) {
  return placementLabels[placements[row.slot]] ?? 'Other';
}

export function rate(count: number, total: number) {
  if (!total) return '—';
  return `${((100 * count) / total).toFixed(1)}%`;
}

// Descriptive Wilson interval for a single conversion rate. Multiple visits
// can come from one browser, so this is never a decision rule for the test.
export function conversionInterval({ created, visits }: MeasurementGroup) {
  if (!visits) return '—';
  const z = 1.96;
  const p = created / visits;
  const center = p + (z * z) / (2 * visits);
  const radius = z * Math.sqrt((p * (1 - p) + (z * z) / (4 * visits)) / visits);
  const scale = 1 + (z * z) / visits;
  return `${rate(Math.max(0, center - radius), scale)} – ${rate(Math.min(scale, center + radius), scale)}`;
}
