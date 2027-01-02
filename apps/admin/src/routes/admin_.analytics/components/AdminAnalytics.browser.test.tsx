import '../../../index.css';
import type { MeasurementGroup } from '@vibes/models';
import { hydrate, render } from 'preact';
import { act } from 'preact/test-utils';
import { renderToString } from 'preact-render-to-string';
import { afterEach, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { AnalyticsReport } from './AdminAnalytics';

const root = document.createElement('div');
const html = document.documentElement;
const originalClasses = html.className;
const total: MeasurementGroup = {
  kind: 'total',
  label: '',
  slot: 0,
  visits: 1000,
  setup: 650,
  submitted: 420,
  created: 350,
  views: 1550,
  activeMs: 34500000,
  clicks: 630,
  quarter: 1200,
  half: 700,
  threeQuarters: 400,
  end: 200,
  impressions: 310,
  clicked: 180,
};
const groups: MeasurementGroup[] = [
  total,
  {
    ...total,
    kind: 'variant',
    label: 'start-v1-shortcut',
    visits: 350,
    views: 400,
    setup: 350,
    submitted: 230,
    created: 200,
  },
  {
    ...total,
    kind: 'variant',
    label: 'start-v1-control',
    visits: 300,
    views: 365,
    setup: 300,
    submitted: 190,
    created: 150,
  },
  { ...total, kind: 'entry', label: 'home' },
  { ...total, kind: 'device', label: 'wide' },
  { ...total, kind: 'source', label: 'google' },
  { ...total, kind: 'page', label: 'home' },
  { ...total, kind: 'page', label: 'create', views: 1400 },
  { ...total, kind: 'placement', label: 'home', slot: 0 },
  {
    ...total,
    kind: 'placement',
    label: 'create',
    slot: 5,
    impressions: 0,
    clicked: 0,
  },
  ...[130, 145, 180, 0, 200, 165, 180].flatMap(
    (visits, index): MeasurementGroup[] =>
      visits
        ? [
            {
              ...total,
              kind: 'day',
              label: `2027-01-0${index + 1}`,
              visits,
              setup: 100,
              submitted: 65,
              created: 50,
            },
          ]
        : [],
  ),
];

afterEach(() => {
  render(null, root);
  root.remove();
  html.className = originalClasses;
});

async function mount(rows: MeasurementGroup[]) {
  const view = (
    <AnalyticsReport
      groups={rows}
      filters={{ days: 7, offset: 0 }}
      lastDay="2027-01-07"
    />
  );
  document.body.append(root);
  root.innerHTML = renderToString(view);
  const first = root.querySelector('section');
  await act(() => hydrate(view, root));
  expect(root.querySelector('section')).toBe(first);
  expect(root.querySelector('table')).toBeNull();
  expect(root.innerHTML).not.toMatch(/NaN|Infinity/);
}

it.each([320, 390, 1280])(
  'shows proportional funnel stages without overflowing at %i px',
  async (width) => {
    await page.viewport(width, 900);
    html.classList.toggle('dark', width === 1280);
    await mount(groups);
    await document.fonts.ready;
    expect(root.scrollWidth).toBeLessThanOrEqual(root.clientWidth);
    expect(root.textContent).toContain('Largest drop · 350 lost (35.0%)');
    const bands = root.querySelectorAll('ol li .gradient-playback');
    expect(bands).toHaveLength(4);
    const widthOf = (index: number) =>
      bands[index].getBoundingClientRect().width;
    expect(widthOf(3) / widthOf(0)).toBeCloseTo(0.35);
    expect(root.textContent).toContain('+7.1 percentage points');
    expect(root.textContent).toContain('Either placement could perform better');
  },
);

it('switches metrics, days, audience and page without mixing denominators', async () => {
  await mount(groups);
  await page.getByLabelText('Compare test metric').selectOptions('clicked');
  await expect
    .element(page.getByText('180 of 310 button impressions').first())
    .toBeVisible();
  await page.getByLabelText('Visit metric').selectOptions('conversion');
  await page.getByLabelText('Inspect day').selectOptions('2027-01-04');
  expect(root.textContent).toContain('No measured visits on this date.');
  await page.getByRole('button', { name: '2027-01-05 · 25.0%' }).click();
  expect(root.textContent).toContain('200 visits');
  await page.getByText('Source').click();
  await expect
    .element(page.getByRole('progressbar', { name: 'Google' }))
    .toHaveAttribute('aria-valuenow', '35');
  await page.getByText('Screen').click();
  await expect
    .element(page.getByRole('progressbar', { name: '768 px and up' }))
    .toBeVisible();
  await page.getByLabelText('Inspect page').selectOptions('create');
  await page.getByText('Click-through').last().click();
  expect(root.textContent).toContain('0 impressions');
  expect(root.querySelector('[aria-label="Start room"]')).toBeNull();
});

it('shows a missing assignment separately from zero conversions', async () => {
  await page.viewport(366, 1250);
  await mount([
    { ...total, visits: 2, setup: 1, submitted: 0, created: 0 },
    {
      ...total,
      kind: 'variant',
      label: 'start-v1-control',
      visits: 1,
      created: 0,
    },
  ]);
  expect(root.textContent).toContain('0 of 1 setup visit');
  expect(root.textContent).toContain('Tied largest drop');
  expect(root.textContent).toContain('No setup visits yet.');
  expect(root.textContent).toContain('Waiting for setup visits');
  expect(root.textContent).not.toContain('B minus A');
});

it('keeps an empty result distinct from a zero conversion rate', async () => {
  await mount([]);
  expect(root.textContent).toContain('No measured visits for these filters.');
  expect(root.querySelector('section')).toBeNull();
});

it('never fills a missing first exposure with a return visit or combines the cohorts', async () => {
  await mount([
    total,
    { ...total, kind: 'variant', label: 'control', visits: 12, created: 4 },
    { ...total, kind: 'variant', label: 'shortcut', visits: 20, created: 3 },
    {
      ...total,
      kind: 'variant',
      label: 'start-v1-control',
      visits: 2,
      created: 1,
    },
  ]);
  expect(root.textContent).toContain('1 of 2 setup visits');
  expect(root.textContent).not.toContain('B minus A');
  await page.getByLabelText('Test audience').selectOptions('all');
  expect(root.textContent).toContain('4 of 12 setup visits');
  expect(root.textContent).toContain('3 of 20 setup visits');
  expect(root.textContent).toContain('B minus A');
  expect(root.textContent).toContain('Includes repeat visits');
  await page.getByLabelText('Test audience').selectOptions('first');
  expect(root.textContent).not.toContain('4 of 12 setup visits');
});
