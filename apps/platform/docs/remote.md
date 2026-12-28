# Zoff Remote

The lightweight web controller for pairing with and operating another Zoff
screen. Visitors can scan the displayed QR code or enter a remote ID and
pairing code manually.

The controller runs in Platform at `/remotes`. Pairing and controlling a
device use a dedicated document with its own styles and settings. It leaves
the local player, remembered room and machine registration alone. The shared
Platform header and footer prefetch route code on intent. Crossing between the
controller and the listening site loads the destination document so each runs
only its own root. Shared elements participate in same-origin view transitions
when motion is enabled.

Both the pairing page and the paired controller use Platform's settings menu.
Opening settings loads the shared preference controls without starting a
player. The room panel uses the same dialog with the controller's own room
actions and permission checks.

Use `/resources/remotes` for the listening device's remote-management action.
The controller uses `/resources/profiles` for device settings and posts to
`/remotes/disconnect` when unpairing.

## Visual preview

![Zoff Remote pairing screen](./screenshots/pairing.png)

## Development

Run `pnpm --filter @vibes/platform dev` and open
`http://localhost:3001/remotes/join`. Run the Platform build and tests to
verify pairing, direct controller links and device settings.

## Loading and compilation

Preact renders app components and shared DOM controls. React Compiler is not
used by the DOM builds. The Latin font
is preloaded in HTML and early response hints, with other supported glyphs
loaded on demand. Safe multi-pass minification and build-time Brotli/gzip
compression reduce transfers without changing the browser target. The shared
server retains content types, encoding negotiation, and immutable asset caching.
