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

Run `pnpm --filter @vibes/tracker test` from the workspace root.
