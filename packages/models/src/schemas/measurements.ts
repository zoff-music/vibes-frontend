import * as v from 'valibot';

export const measuredPages = [
  'home',
  'listening',
  'watching',
  'queue',
  'videos',
  'cinema',
  'apps',
  'rooms',
  'faq',
  'explore',
  'create',
] as const;
export const trafficSources = [
  'direct',
  'google',
  'search',
  'referral',
  'internal',
] as const;
export const viewportGroups = ['narrow', 'wide'] as const;
// Append only. The collector and the report use the same bit positions.
export const placements = [
  'primary',
  'steps',
  'questions',
  'guides',
  'rooms',
  'submit',
  'name',
  'dice',
  'password',
  'settings',
  'preview',
  'downloads',
  'secondary',
] as const;

export const visitSchema = /* @__PURE__ */ v.object({
  visitId: v.pipe(v.string(), v.uuid()),
  entry: v.picklist(measuredPages),
  source: v.picklist(trafficSources),
  device: v.picklist(viewportGroups),
  expires: v.number(),
});

export const firstSetupVariants = {
  control: 'start-v1-control',
  shortcut: 'start-v1-shortcut',
} as const;

export const measurementSchema = /* @__PURE__ */ v.strictObject({
  ...v.omit(visitSchema, ['expires']).entries,
  page: v.picklist(measuredPages),
  viewId: v.pipe(v.string(), v.uuid()),
  variant: v.picklist([
    '',
    'control',
    'shortcut',
    firstSetupVariants.control,
    firstSetupVariants.shortcut,
  ]),
  activeMs: v.number(),
  depth: v.number(),
  present: v.number(),
  seen: v.number(),
  clicked: v.number(),
  clicks: v.number(),
  submitted: v.boolean(),
  created: v.boolean(),
});

export const measurementSearchSchema = /* @__PURE__ */ v.object({
  days: v.picklist([1, 7, 28]),
  offset: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(29)),
  source: v.optional(v.picklist(trafficSources)),
  device: v.optional(v.picklist(viewportGroups)),
  entry: v.optional(v.picklist(measuredPages)),
});

export const measurementGroupsSchema = /* @__PURE__ */ v.array(
  v.object({
    kind: v.picklist([
      'total',
      'day',
      'entry',
      'page',
      'source',
      'device',
      'variant',
      'placement',
    ]),
    label: v.string(),
    slot: v.number(),
    visits: v.number(),
    setup: v.number(),
    submitted: v.number(),
    created: v.number(),
    views: v.number(),
    activeMs: v.number(),
    clicks: v.number(),
    quarter: v.number(),
    half: v.number(),
    threeQuarters: v.number(),
    end: v.number(),
    impressions: v.number(),
    clicked: v.number(),
  }),
);

export type Measurement = v.InferOutput<typeof measurementSchema>;
export type MeasurementVisit = v.InferOutput<typeof visitSchema>;
export type MeasurementSearch = v.InferOutput<typeof measurementSearchSchema>;
export type MeasurementGroup = v.InferOutput<
  typeof measurementGroupsSchema
>[number];
