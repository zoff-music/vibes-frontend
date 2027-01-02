# @vibes/tracker

The first-party browser tracker measures visits on public pages and room setup.
Platform selects eligible top-level routes and loads the package on demand.
Admin displays the aggregated results at `/admin/analytics`.

- `observePage(page, send)` starts a view and immediately sends its first
  snapshot. Call the returned cleanup function on navigation. It removes
  listeners, cancels timers and flushes outstanding changes once.
- `@vibes/tracker/room` exposes `measureRoomAttempt()` to the create action.
  Call its completion callback only after a successful create response. The
  callback stays bound to the submitting view across navigation. This small
  entry point keeps the observer out of the action's static imports.
- `@vibes/models` defines the allowed page keys and `data-measure` placements.
  A click counts as an impression. Otherwise half the section or viewport must
  remain on screen for 750 ms. Active time stops when the page loses focus
  or after five seconds without interaction.
- The Smolter action calls `submitSnapshot` from `@vibes/tracker/submit`.
  It validates serialized data against `measurementSchema` from `@vibes/models`
  before calling `recordMeasurement` from `@vibes/api`.

Each snapshot has a random view ID. A tab reuses its visit ID for up to 30
minutes. The tracker respects browser opt-outs. Never include room names,
form values or raw URLs. Platform passes snapshots to its Smolter action
and `@vibes/api` sends them without cookies or a referrer.

## Browser experiments

Import `splitAudience` from `@vibes/tracker/server` in server modules only.
Create the split once per run. The host-only HTTP-only group cookie contains
one of ten shared numbers for up to 180 days. Keep the run key and group
ordering fixed. A request with a browser privacy signal receives no assignment.

The Start room comparison uses a separate 180-day first-party flag containing
only 1. The first measured setup visit claims it with a Web Lock. The temporary
visit ID and variant stay in that tab's session storage. Return visits and
browsers without usable storage or locks remain in the all-visits funnel.
The API only receives fixed variant labels. The first-visit labels are a subset
of all visits. A storage reset or a second device can create a new enrollment.
The marker is set before sending, so a lost request can undercount enrollment.
Do not use these counts as account or person identifiers.

Run `pnpm --filter @vibes/tracker test` from the workspace root.
