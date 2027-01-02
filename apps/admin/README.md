# Zoff Admin

The separately served administration application for managing Zoff rooms and
users through the protected admin route surface.

The shared `SiteBackground` from `@vibes/ui/web` matches the platform landing
page's themed gradient, glow, desktop scanlines and moving perspective grid.
It stays outside document flow, pauses in hidden tabs and respects reduced
motion. Login and error views use the same background without opaque page layers.

The overview separates Music and Watch totals. Room cards label the immutable
room type beside the room name. Search, chat and audience charts show the five highest-activity rooms, an
explicit Other rooms aggregate and any unattributed activity. Bounded legends
show exact totals (peaks for audience), and a searchable, paginated room list
supports individual drill-down by display name or ID. Chart
type filters select Music or Watch before ranking and grouping rooms; search
keeps separate cached and uncached lines. Audience breakdowns remain sampled at
the overall peak minute, rather than inventing independent per-type peaks.
Deleted rooms and older responses with no room type remain unknown in All rooms.

Under Users, Moderators manages admin accounts. The Users tab at
`/admin/users/listeners` lists active connections by room in pages of 15.
The backend infers client and device labels from stream requests. These
estimates never determine permissions. Generic OkHttp connections have no
reliable phone or TV distinction.

## Analytics

`/admin/analytics` uses the same verified administrator session as other
reports. It opens on the last seven Oslo calendar days including today. Select
Today so far to check a release or compare complete 7- or 28-day periods. Filter by
entry page, referral category and viewport group. Each visit lasts at most
30 minutes in a tab. A visitor may have several visits.

The room funnel counts distinct visits reaching setup, making a valid create
request and receiving a successful response. An exit can mean a visitor joined
an existing room. AI-generated rooms and other apps are outside this funnel.
Page views, button reach and clicked views are separate from visit counts.
Band widths show the share of all visits at each step. Drop-off uses the
preceding step as its denominator. The largest drop is ranked by visit count.

The first test compares placing Start room after settings (A) with placing it
below the name (B). The default audience shows successful creations per
first measured setup visit in each browser since enrollment began. All setup
visits includes those first visits, repeat visits and the earlier pilot data.
Never sum these overlapping audiences. Browsers with unavailable storage or
locking only appear in the all-visits measurement. Device changes and storage
resets can count a person again. Check assignment balance, submission failures
and narrow screens. The Wilson ranges describe each rate. B minus A uses a
Newcombe interval in percentage points assuming independent observations.
Treat this pilot as exploratory. Use it to size a separately planned test.

Choose a visit metric to compare the daily bars with entry pages, traffic
sources or screen widths. Select a day for its visit counts. Dots indicate
days without measured visits, including dates before tracking started.
Select a page under Page engagement to examine scroll depth, button reach
and click-through. A dash means the denominator is missing.

## Visual preview

![Zoff Admin sign-in screen](./docs/login.png)

## Development

From the repository root:

```sh
pnpm --filter @vibes/admin dev
```

The development server runs at `http://localhost:3005/admin/login`; the dashboard is at `/admin/overview`.

Validate the app with:

```sh
pnpm --filter @vibes/admin lint
pnpm --filter @vibes/admin typecheck
pnpm --filter @vibes/admin build
pnpm --filter @vibes/ui test
pnpm exec playwright install chromium
node packages/ui/tests/charts.integration.test.ts
```
