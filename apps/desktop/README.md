# Zoff Desktop

Zoff Desktop is a Tauri 2 desktop app using each operating system’s webview. The application
shares Platform's Preact/Smolter routes, room library, themes, Zustand stores,
API/SSE clients, and official YouTube and SoundCloud players. Desktop-only Rust
owns windows, macOS sharing, login items, media shortcuts and persistent native
settings. A small typed bridge exposes those operations to the shared UI.

## Local development

Install Rust (stable), Xcode Command Line Tools, Node and pnpm. From the workspace:

```sh
pnpm install
pnpm --filter @vibes/platform build
pnpm --filter @vibes/desktop start
pnpm --filter @vibes/desktop build
```

`start` runs Tauri in development mode using the production Platform build.
`build` rebuilds Platform and produces `src-tauri/target/release/bundle/macos/Zoff.app`.
`package` is the same complete build. Run `build:shell` before a direct Cargo check.
The app identifier is `me.zoff.desktop`.

Every installer includes the Platform SSR bundle, content-hashed client assets,
and an official Node runtime pinned by SHA-256 in `resources/node-runtime.json`.
No checkout, package manager or system Node is needed after installation. The
build downloads the matching runtime from nodejs.org and verifies it before use;
Homebrew-linked executables must never be distributed. macOS release builds sign
the bundled Node executable with JIT entitlements before signing the application.

`--route=/path` opens the main window at a local route, e.g.
`open -n -a Zoff --args --route=/electro`. Zoff runs as a single instance: a
second launch focuses the running app and hands it the route.
Local builds are unsigned development builds. Distribution requires the signing and release workflow described below.

## Shared server and persistence

A supervised Node sidecar runs the existing Platform SSR bundle and streams its
API proxy on `http://localhost:3018`, bound to loopback only. A stable origin
preserves web storage across restarts and provides the HTTP origin required by
provider embeds. Startup fails if that port is occupied; it does not silently
switch profiles or connect to an unrelated server. The sidecar exits when its
parent pipe closes. No development server runs inside the packaged app.

WKWebView uses persistent website storage. Main and floating windows use the same
default data store. Session cookies remain subject to backend expiry and revocation.
Saved names, recent/favourite rooms and administrator-room metadata stay in the
shared Platform implementation; raw administrator passwords are not stored.

## Native behavior

- Closing the window keeps Zoff running, like other Mac apps; clicking the Dock
  icon reopens the library. Quit with Cmd+Q.
- The window controls sit centred in the 52 pt unified toolbar. Double-clicking
  empty toolbar space zooms the window, and initial window background colour
  follows macOS light/dark appearance to avoid flashes before first paint.
- Full dynamic menu bar: Settings; File (New Room, Generate with AI, Library,
  Find Rooms); View (sidebar, Up Next / Chat / People, inspector, Back/Forward);
  Controls (Play/Pause, Next, Volume Up/Down, Mute, Resume Last Room); Room (Add
  Songs, Copy Room Link, Share, Favourite, Room Settings); Window; Help.
  Room- and playback-dependent items update enabled state and Play/Pause label
  in place. Playback items go to whichever window is playing. Space, Cmd+Arrow
  and Opt+Cmd+Down stay page shortcuts so they keep working in text fields.
- Native contextual menus, anchored macOS Share picker (`NSSharingServicePicker`),
  window dragging and saved window bounds; external links outside Zoff and
  official YouTube/SoundCloud embeds open in the default browser.
- Light/dark appearance follows the shared application's theme.
- The sidebar exposes Discover, Recent Rooms, Favourite Rooms and My Rooms.
- Settings stays in the bottom-left and opens a floating two-pane modal with
  searchable sections over the live workspace. Add Song / Add Video opens a
  matching floating modal with single-source YouTube and SoundCloud search, link
  and playlist import, and Fill with AI without shifting the room layout. Native
  Settings, New Room, Add Songs, Favourite, Library and playback shortcuts
  dispatch to shared application flows.
- A floating player uses a second borderless, always-on-top webview on every
  Space (including full-screen apps), placed bottom-right the first time and then
  where you left it. It reacts to the first click without taking focus, uses the
  same room UI and shared cookies. Returning hands playback back to the main
  player. Moving a provider between windows reloads its embed.
- Open at login uses `--background`, deferring WebKit window creation until the
  Dock icon is clicked or Play is pressed. Optional media-key ownership checks
  real macOS Accessibility permission (`AXIsProcessTrusted`) and registers
  Play/Pause, Next and Previous.
- Provider iframes receive no bridge. Native capabilities are limited to the two
  named windows at the application's exact loopback origin.

The official provider controls, branding, links and ads must remain unobstructed.
YouTube's player remains at least 200 × 200 CSS pixels. WebKit's media configuration
allows autoplay and desktop runs players in `autoplayOnly` mode without
click-to-play overlays.

## Validation

```sh
pnpm lint
pnpm typecheck
pnpm --filter @vibes/desktop validate
pnpm --filter @vibes/desktop validate:native
pnpm --filter @vibes/platform test
```

## Performance

- Release binary uses thin LTO, size optimization, and symbol stripping
  (`Zoff.app` is approximately 155 MiB with the official Node runtime and UI included).
- The main view may be throttled while hidden or minimized but is never
  suspended, so a room keeps playing. The floating player is never throttled.
- Open-at-login (`--background`) skips creating the WebKit view until needed
  (~21 MB shell + ~50 MB sidecar, 0.00% CPU).
- The Platform SSR server bundle (`dist/server/index.js`) is ~536 KB (trimmed
  from ~1.5 MB by separating `@vibes/serve` Express/metrics/OTel SDK imports
  from route helpers), and the Node sidecar runs with `--max-semi-space-size=1
  --max-old-space-size=192 --optimize-for-size` (~50 MB, 0.00% idle CPU).
- Measured locally across all processes (shell + sidecar + WebKit):
  - Library idle: **~0.00% CPU**, **~162 MB** `phys_footprint`
  - In a 490-song room (`/electro`): **~278 MB** `phys_footprint`
  WebKit runs provider frames inside the page's content process.

## Versions and updates

Run `pnpm --filter @vibes/desktop version:set X.Y.Z` to update package.json,
Tauri config, Cargo.toml and Cargo.lock together, then commit the reviewed source.
Use increasing stable SemVer versions. The About panel and native bridge use the
Tauri version; release preparation rejects mismatched versions.

Release builds check for updates 15 seconds after launch and then hourly. One
poller runs in the main window, independent of room navigation. When a newer
release exists, the sidebar shows **Update Available** and Settings → About
shows **Update & Restart** with the release notes. One click downloads the
signed update with progress, installs it and restarts Zoff. Nothing downloads
or restarts until the user clicks. A failed download stays retryable.
Unsigned local builds show that updates require a signed release build.

Release builds set `ZOFF_DESKTOP_RELEASE=1`, which enables the updater UI. The
updater public key and feed (`https://assets.zoff.me/desktop/latest.json`) are
committed in `tauri.conf.json`; the private key never enters this repository.
The native updater verifies every signature before installing.
Only the main app’s exact localhost origin has updater and restart permissions.

## Release pipeline

This repository owns everything needed to build a release. `vibes-infra` only
runs it with credentials and hosts the result:

1. Bumping the version on `main` (or changing `release/`) triggers
   `desktop-release.yaml`, which publishes the self-contained Linux builder image
   `ghcr.io/zoff-music/vibes-frontend/desktop` using GitHub Actions BuildKit
   layer caching. It runs separately from the web `release.yaml`, so it never
   delays a Platform deploy. Run it by hand from the Actions tab to rebuild.
2. `release/Dockerfile` bundles every pinned toolchain (Rust with Linux, Windows
   and macOS targets, `cargo-xwin`, NSIS/LLVM, `osxcross`, `rcodesign`,
   `libdmg-hfsplus`, `hfsprogs`, Python DMG helpers, Node), `node_modules`, the
   Platform build, all four bundled Node runtimes, and fetched Cargo crates. No
   macOS runner or signing credential is used in GitHub Actions.
3. Flux pins the image in `vibes-infra`, which runs it once as a Kubernetes Job
   on the VM. It mounts the OpenBao credentials as files, attaches a persistent
   build-cache volume (`ZOFF_BUILD_CACHE`) for Cargo and `cargo-xwin`, and
   attaches the download volume.
4. `release/release.sh` does the rest:
   - Skips unless the version is newer than the live feed.
   - Builds the Linux AppImage, the Windows NSIS installer (cross-compiled), and
     both macOS targets (`aarch64-apple-darwin` Apple Silicon and
     `x86_64-apple-darwin` Intel) cross-compiled with `osxcross`.
   - Assembles `Zoff.app`, ad-hoc signs it with `rcodesign`, and creates the
     styled drag-to-Applications `.dmg` (`release/package-macos.py`) with
     1x/2x Retina background, custom volume icon, and Finder `.DS_Store` layout.
   - Signs every update (including macOS `.app.tar.gz`) with the Tauri key.
   - Publishes `vX.Y.Z/`, the stable download links and `latest.json` to
     `https://assets.zoff.me/desktop/`. `latest.json` is written last, and the
     Apps page shows download links only once it exists.

macOS builds are ad-hoc signed with `rcodesign` until a Developer ID Application
certificate exists. Gatekeeper then asks first-time users to approve Zoff under
**System Settings → Privacy & Security → Open Anyway**. Because macOS bundling
and signing happen inside the VM release Job, enabling Developer ID signing and
notarization later only requires supplying credentials through OpenBao on the VM.

To regenerate the background, edit and render it at 660×400 and 1320×800 as
`release/dmg/background.png` and `background@2x.png`. `release/package-macos.py`
combines them into a two-page Retina TIFF (72 DPI and 144 DPI).

Add new build dependencies to the Dockerfile, never to `vibes-infra`. Never
reuse a published version. To test the builder locally:

```sh
docker build --platform linux/amd64 -f apps/desktop/release/Dockerfile .
```

Supported release targets: macOS 13.5+ Apple Silicon and Intel (DMG), Windows x64
(NSIS), Linux x64 (AppImage, built on Ubuntu 24.04, so glibc 2.39+). Linux auto-updates require a writable AppImage;
package-manager installations should be updated through their package manager.
Linux needs the distro’s libatomic runtime (libatomic1 on Ubuntu) and AppImage/FUSE support.
The isolated runtime test executes the bundled Node and server in a temporary
directory, serves static assets and SSR, and fails on missing runtime dependencies.

```sh
pnpm --filter @vibes/desktop test:runtime
```

Cross-platform native builds and signed update installation still need validation
on their respective operating systems before the first public release.
