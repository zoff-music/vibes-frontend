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
