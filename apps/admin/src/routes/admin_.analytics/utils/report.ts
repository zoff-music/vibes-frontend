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

export function count(n: number) {
  return n.toLocaleString('en-US');
}

export function funnelSteps(group: MeasurementGroup) {
  const stages = [
    { name: 'Measured visits', value: group.visits },
    { name: 'Opened room setup', value: group.setup },
    { name: 'Submitted a room', value: group.submitted },
    { name: 'Created a room', value: group.created },
  ];
  return stages.map(({ name, value }, index) => {
    const previous = stages[index - 1]?.value ?? value;
    return { name, value, previous, lost: previous - value };
  });
}

// The backend groups visits by the first observation in Oslo. Do calendar
// arithmetic on the date alone so a 23- or 25-hour day is still one column.
export function lastReportDay(now: Date, offset: number) {
  const local = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Europe/Oslo',
  }).format(now);
  const date = new Date(local);
  date.setUTCDate(date.getUTCDate() - offset);
  return date.toISOString().slice(0, 10);
}

export function dailySeries(
  groups: MeasurementGroup[],
  last: string,
  days: number,
) {
  const byDate = new Map(groups.map((group) => [group.label, group]));
  return Array.from({ length: days }, (_, index) => {
    const date = new Date(last);
    date.setUTCDate(date.getUTCDate() - days + 1 + index);
    const key = date.toISOString().slice(0, 10);
    return { date: key, group: byDate.get(key) };
  });
}
