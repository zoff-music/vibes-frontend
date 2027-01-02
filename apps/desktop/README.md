# Zoff Desktop

Zoff Desktop is a standalone Tauri 2 application. Rust owns the windows, menus,
macOS sharing, login items, media shortcuts, Cast discovery, updates and
persistent settings. The system webview runs the Preact client from
`src/main.tsx`. It talks to Rust over a typed bridge and uses shared packages
for the room library, theme, playback controls, API and SSE.

![Zoff Desktop Discover library with live rooms and the public room table](./docs/discover.png)

![Zoff Desktop New Room with AI start, name and playback settings](./docs/new-room.png)

## Local development

Install Rust (stable), Node and pnpm. Mac builds also need Xcode 26 or newer
with the macOS SDK and App Intents tools selected. From the workspace root, run

```sh
pnpm install
pnpm --filter @vibes/desktop start
pnpm --filter @vibes/desktop build
```

`start` and `build` both run `build:shell`. It compiles this app's Vite entry,
renders the tray at build time and generates the bridge and native theme.
Run it before a direct Cargo check. `package` runs the same build as `build`.
On macOS the result is `src-tauri/target/release/bundle/macos/Zoff.app`.
The app identifier is `me.zoff.desktop`.

The Rust binary embeds the desktop document and content-hashed assets.
No other app build, Node runtime or package manager is needed to run it.

`--route=/path` opens the main window at a local route, e.g.
`open -n -a Zoff --args --route=/electro`. Zoff runs as a single instance: a
second launch focuses the running app and hands it the route.
Local builds are unsigned development builds. Distribution requires the signing and release workflow described below.

### App icon

The full-bleed artwork is in `resources/zoff-94e7009b30f3.png`. To regenerate
the desktop sizes, run `pnpm exec tauri icon resources/zoff-94e7009b30f3.png --output <temporary-directory>`
from `apps/desktop`. Copy the top-level PNG, ICO and ICNS files into
`src-tauri/icons`. Keep the separate monochrome tray artwork. Raycast uses a
copy of the 512 px `icon.png` named with the first 12 hex digits of its SHA-256
in `apps/raycast/assets`, referenced by its package manifest.

## Spotlight, Shortcuts and Raycast

Open Zoff Desktop and join a room. You can return to the library or switch
apps. If the floating player is open, commands go to its room.

- **Search and Add to Zoff** finds songs and videos. Enter at least three
  characters, choose a result and press Return. Raycast has a source picker.
  In Apple’s picker, prefix the query with `sc:` to search SoundCloud in a
  Music room that has it enabled.
- **Add Link to Zoff** queues one YouTube video or SoundCloud track. Use this
  action for a saved shortcut that should always add the same item.
- **Skip in Zoff** follows the room’s permissions. It casts a vote in rooms
  that use votes and reports the current count.

Search for Zoff in Shortcuts or in Spotlight on macOS 26 and later. Both
use the actions built into the Mac app. For Raycast, get the [extension from
the Apps page](https://zoff.me/discovery/apps#mac-launchers) and open the
download with a version of Raycast that supports `.rayext` bundles. See the
[Raycast setup guide](../raycast/README.md) for development and updates.

The active player shares identical launcher searches for five seconds. While
you type, it sends only the most recent waiting query and spaces searches
for each source at least a second apart. A short server cooldown triggers one
retry for the current search only. Queue changes and skips are never retried.

### Other launchers

On macOS and Linux, a launcher can call the running app’s command-line client.
Point `zoff` at the executable in your installed copy. For example, on macOS

```sh
zoff=/Applications/Zoff.app/Contents/MacOS/zoff-desktop
"$zoff" --launcher status
"$zoff" --launcher search "night train" youtube
"$zoff" --launcher search "night train" soundcloud
"$zoff" --launcher add "<id from the selected result>"
"$zoff" --launcher add "https://youtu.be/dQw4w9WgXcQ"
"$zoff" --launcher skip
```

Every command returns one line of JSON. Status includes `room` and `sources`.
Search returns `room` and `items`. Pass a result’s `id` as an argument to
`add`. IDs are single-use and expire when the player changes rooms or newer
searches displace them. Add and skip return `message`, including duplicate
and vote outcomes. Errors return `error` with exit code 1. After a timeout,
check the room before trying again.

Launchers connect over a Unix socket in a private directory under Zoff’s
application data. Other programs running as the same OS user can use these
controls. The socket accepts no room target, credentials or arbitrary queue
metadata. Zoff’s player submits the same room actions used by its controls.
There are no launcher routes on the loopback HTTP server.

## Window navigation and persistence

A Rust server in `src-tauri/src/server.rs` binds only to loopback at
`http://localhost:3018`. It serves the embedded files directly and returns the
desktop document for page paths. It streams `/api/*` requests, including SSE,
to `https://zoff.me` and removes the `Secure` cookie attribute for the HTTP
loopback origin. The fixed origin preserves web storage across restarts and
provides the origin required by provider embeds. Startup fails if the port is
occupied.

The sidebar and toolbar appear from local data. Window commands and local
links use the webview history. Views call typed functions in `src/requests`
through their hooks. Changing room panels keeps the player and subscription
mounted. Changing rooms cancels the previous read. Settings and preview panels
load when opened. There is no Smolter route tree or data endpoint.

WKWebView uses persistent website storage. Main and floating windows use the same
default data store. Session cookies remain subject to backend expiry and revocation.
Saved names, recent/favourite rooms and administrator-room metadata stay in the
shared room library. Raw administrator passwords are never stored.
The library loads 12 rooms per page, including playback and queue counts.
The sidebar shows the first six favourites and links to the full list.
While the window
is visible, saved rooms on the active page refresh once a minute. Favourite
shortcuts in the sidebar page through local names without fetching playback.

## Native behavior

- On macOS, closing the window keeps Zoff running. Clicking the Dock icon
  reopens the library. Quit with Cmd+Q.
- On Windows, X or Alt+F4 in the main window quits Zoff, including the
  floating player. Minimize keeps playback running. Launching Zoff again
  or clicking its tray icon restores a minimized window or opens the library
  after background startup. Right-click the icon for Now Playing or Open Zoff.
- The main Windows window combines the sidebar toggle, Zoff menu (F10),
  history, room tools and caption buttons in one 52 px toolbar. The native
  menu stays attached for shortcuts and opens from the Zoff button. Zoff
  restores the saved size without a second caption. If the toolbar fails to
  mount within two seconds, the system frame provides window controls.
- On macOS the traffic lights sit in the toolbar and the initial window
  background follows the system appearance. Double-clicking empty toolbar
  space zooms or restores the main window.
- Full dynamic menu with Settings, File (New Room, Generate with AI, Library,
  Find Rooms); View (sidebar, Up Next / Chat / People, inspector, Back/Forward);
  Controls (Play/Pause, Next, Volume Up/Down, Mute, Resume Last Room); Room (Add
  Songs, Copy Room Link, Share, Favourite, Room Settings); Window; Help.
  Room- and playback-dependent items update enabled state and Play/Pause label
  in place. Playback items go to whichever window is playing. Space, Cmd+Arrow
  and Opt+Cmd+Down stay page shortcuts so they keep working in text fields.
- Native contextual menus, anchored macOS Share picker (`NSSharingServicePicker`),
  window dragging and saved window bounds; external links outside Zoff and
  official YouTube/SoundCloud embeds open in the default browser.
- macOS uses the system Now Playing controls, without a second Zoff menu-bar
  player. Its media-control helper mirrors the track duration and position so
  the Touch Bar does not show the helper's eight-second loop. Windows and Linux
  retain the optional system-tray player.
- WebKit content processes use the `Zoff Web Content` Activity Monitor label on
  macOS versions supporting WebKit's process-name configuration. The loopback
  origin and persistent storage stay unchanged.
- Shell builds generate Rust background colors from the light and dark
  `--theme-bg` rules in `@vibes/tailwind/base.css`. The shared stylesheet
  supplies the rest of the colors, typography and animations.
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
- Provider iframes receive no bridge. The main and floating windows have
  separate capabilities at the application's exact loopback origin. The tray
  can only read playback state, issue playback commands and resize itself.

The official provider controls, branding, links and ads must remain unobstructed.
YouTube's player remains at least 200 × 200 CSS pixels. WebKit's media configuration
allows autoplay and desktop runs players in `autoplayOnly` mode without
click-to-play overlays.

## Casting

WebKit has no Google Cast SDK, so `src-tauri/src/cast.rs` is a native Cast v2
sender. Opening the Cast panel starts Bonjour discovery of `_googlecast._tcp`
devices. Rust sends device changes to open pickers and stops discovery when
the last picker closes or becomes hidden. Entering a room alone never
triggers the macOS Local Network prompt. A Cast session can stay connected
independently of discovery.
Choosing a device opens a TLS connection to it, launches Zoff's custom
receiver (`1FAF5D9F`, the same receiver Chrome and the mobile apps use) and
relays JSON on `urn:x-cast:com.vibez.cast`. `DesktopCastManager` in `src/services/cast`
sends the same `joinRoom` handshake and playback messages as the Chrome sender,
through `window.zoffDesktop.cast`. The Local Network usage string and Bonjour
service live in `src-tauri/Info.plist`, which both `tauri build` and the
release packager merge into the app's Info.plist.

## Validation

```sh
pnpm lint
pnpm typecheck
pnpm --filter @vibes/desktop validate
pnpm --filter @vibes/desktop validate:native
pnpm --dir apps/raycast validate
```

## Performance

- Release binary uses thin LTO, size optimization, and symbol stripping
  (`Zoff.app` is approximately 13 MiB with the UI included; no Node runtime).
- Capabilities grant only the commands the bridge calls. Tauri compiles each
  granted command's remote URL pattern into regular expressions, so `core:default`
  alone cost the shell about 15 MB.
- The shell shares two Tokio workers between Tauri, the loopback server and
  Cast. Rust builds the application menu once and updates only changed controls.
- On macOS, one minute without playback triggers a single WebKit cache
  release. Playback cancels the pending release. No memory polling runs.
- On Windows, WebView2 uses its low memory target when minimized and after
  15 seconds without input. Interaction or restore requests the normal target.
  The controller keeps drawing when needed to start a track or play muted video.
- Linux uses WebKitGTK's document browser cache for the shared web context.
- Hiding the main window keeps room playback and live updates running. After
  30 seconds both hidden and paused, the provider frame is released until the
  window returns or playback resumes. The floating player stays mounted.
- The build renders the desktop tray controls to `tray.html` with the shared
  stylesheet. Rust sends playback and progress through a channel only while
  the popover is open. The popover loads no router or app stores and releases
  its webview three seconds after closing. An empty tray opens Zoff directly.
- Open at login (`--background`) defers creating a webview until it is needed.
- Measure all app processes together. On Windows, report private working set
  and committed memory separately. Compare the same window dimensions, room,
  track, playback quality, input activity and time since launch.

## Versions and updates

Run `pnpm --filter @vibes/desktop version:set X.Y.Z` to update the Desktop and
Raycast manifests, Tauri config, Cargo.toml and Cargo.lock together. Add a
`## X.Y.Z - YYYY-MM-DD` entry with `### Features` / `### Fixes` bullets to the
top of [CHANGELOG.md](./CHANGELOG.md), then commit the reviewed source.

The changelog is the release notes. The bridge embeds the running version's
entry, and `release/release.sh` publishes the new version's entry as `notes`
in `latest.json`. A version without an entry fails to build or release.
Settings → About shows What’s New for an available update and for the
installed version, plus a Full Changelog link. Help → Release Notes opens the
same page.
Use increasing stable SemVer versions. The About panel and native bridge use the
Tauri version; release preparation rejects mismatched versions.

Rust checks for updates 15 seconds after the main window opens in a release
build and then hourly while it remains open. When a newer
release exists, the sidebar shows **Update Available** and Settings → About
shows **Update & Restart** with the new version's What’s New. One click downloads the
signed update with progress, installs it and restarts Zoff. Nothing downloads
or restarts until the user clicks. A failed download stays retryable.
Unsigned local builds show that updates require a signed release build.

Release builds set `ZOFF_DESKTOP_RELEASE=1`, which enables the updater UI. The
updater public key and feed (`https://assets.zoff.me/desktop/latest.json`) are
committed in `tauri.conf.json`; the private key never enters this repository.
The native updater verifies every signature before installing.
Only the main app’s exact localhost origin has updater and restart permissions.

## Release pipeline

1. On a version bump or a change to `apps/desktop/release/` on `main`,
   `release.yaml` runs security checks and tests once for all apps. The tests
   run `scripts/stage-desktop-release.sh` to stage the tested desktop assets
   and tracked release sources with independently packaged Raycast downloads.
   To retry from Actions, run
   `desktop-release.yaml` on `main`. This uses the same checks and desktop jobs.
2. In parallel, `desktop-toolchain` looks up a Linux compiler image by the
   hash of the Dockerfile, manifests, lockfiles and patches. Only the release
   versions in the Desktop and Cargo manifests are normalized. The real
   versions are restored in the release layer. A miss rebuilds the changed
   layers using the previous registry cache. The toolchain includes Rust,
   Swift, osxcross, cargo-xwin, NSIS, LLVM, signing and packaging tools, Node,
   the required workspace dependencies and downloaded crates.
3. Once checks pass, `desktop-image` adds the release files to that exact
   toolchain digest with BuildKit's `COPY --link`. Only the resulting
   `ghcr.io/zoff-music/vibes-frontend/desktop:main-<timestamp>-<commit>`
   tag matches Flux. Flux pins its digest in `vibes-infra`. The self-hosted
   runner starts a single Kubernetes Job per digest on the Linux VM, with
   OpenBao credentials, the build cache and the download volume mounted.
4. On the VM, `release/release.sh` performs the following steps.
   - Skip versions already published or superseded by the live feed.
   - Reuse a verified unsigned App Intents library and metadata from
     `ZOFF_BUILD_CACHE` when the Swift source, metadata generator and toolchain
     recipe match. Otherwise compile both architectures using Linux Swift,
     the macOS SDK from osxcross, LLVM and lipo. Both must agree on the actions.
     With a warm Rust cache this runs alongside the Linux and Windows builds.
   - Verify the staged `Zoff-Raycast.rayext` and `Zoff-Raycast-Import.zip`
     archives, then sign both downloads with the Tauri key. Record their URLs and
     signatures under `extensions.raycast` and `extensions.raycastImport` in the feed.
   - Build the Linux AppImage, the Windows NSIS installer (cross-compiled), and
     both macOS targets (`aarch64-apple-darwin` Apple Silicon and
     `x86_64-apple-darwin` Intel) cross-compiled with `osxcross`.
   - Package each Mac build as soon as its binary is ready. Each job signs
     the app and App Intents library with a Developer ID Application certificate,
     submits the app to Apple and staples its accepted ticket. It creates the
     styled drag-to-Applications `.dmg` (`release/package-macos.py`) with
     1x/2x Retina background, custom volume icon, and Finder `.DS_Store` layout.
     The DMG is then signed, notarized and stapled too.
   - Sign every update (including macOS `.app.tar.gz`) with the Tauri key.
   - Wait for both Mac packages to succeed, then publish `vX.Y.Z/`, the stable download links and `latest.json` to
     `https://assets.zoff.me/desktop/`. `latest.json` is written last, and the
     Apps page shows the Raycast download only when the feed advertises
     the signed extension for that exact version.

Published macOS builds require `APPLE_SIGNING_P12` (binary PKCS#12),
`APPLE_SIGNING_P12_PASSWORD` (plain password file), and `APPLE_NOTARY_API_KEY`
(the JSON format from `rcodesign encode-app-store-connect-api-key`) mounted in
the release credentials directory. Values never enter the builder image or Git.
Use a PKCS#12 encoding supported by rcodesign (SHA-1 MAC and 3DES PBE); OpenSSL
3's default AES/PBES2 export is not supported by the pinned signing tool.
Signing uses hardened runtime and a secure timestamp. Apple rejection, missing
credentials or stapling failure aborts publication and leaves the live feed intact.
The updater archive is created only after the app's ticket is attached, so both
installation paths carry notarization. Local development builds remain unsigned.

To regenerate the background, edit and render it at 660×400 and 1320×800 as
`release/dmg/background.png` and `background@2x.png`. `release/package-macos.py`
combines them into a two-page Retina TIFF (72 DPI and 144 DPI).

Add new build dependencies to the Dockerfile, never to `vibes-infra`. Never
reuse a published version. To test the release compiler without signing
credentials, build the image and run just the App Intents step on Linux.

```sh
pnpm --filter @vibes/desktop build:shell
work=$(mktemp -d)
python3 apps/desktop/release/prepare-image.py dependencies "$work/dependencies"
bash scripts/stage-desktop-release.sh "$work/payload"
docker build --platform linux/amd64 -t zoff-toolchain -f apps/desktop/release/Dockerfile "$work/dependencies"
docker build --platform linux/amd64 --build-arg TOOLCHAIN=zoff-toolchain -t zoff-builder -f apps/desktop/release/payload.Dockerfile "$work/payload"
docker run --rm --platform linux/amd64 --network none --entrypoint bash zoff-builder apps/desktop/macos/build-intents.sh
```

The release needs no macOS runner or prebuilt Swift files. The Linux Swift
compiler emits the type names, localized strings and parameter summaries.
`macos/metadata.py` fills the static fields from `macos/metadata-template.json`,
which records the Xcode metadata format for the current types of actions and
parameters. When adding a new type, compare both files in
`release/macos/intents/Metadata.appintents` with the output of the same script
on a Mac. Native development builds use Xcode’s metadata processor directly.

Supported release targets: macOS 13.5+ Apple Silicon and Intel (DMG), Windows x64
(NSIS), Linux x64 (AppImage, built on Ubuntu 24.04, so glibc 2.39+). Linux auto-updates require a writable AppImage;
package-manager installations should be updated through their package manager.
Linux needs the distro’s libatomic runtime (libatomic1 on Ubuntu) and AppImage/FUSE support.
The loopback server's routing, cookie and content-type rules are covered by Rust
unit tests (`cargo test` in `src-tauri`), and the shell document by Vitest
(`src/shell.test.ts`).

Cross-platform native builds and signed update installation still need validation
on their respective operating systems before the first public release.
