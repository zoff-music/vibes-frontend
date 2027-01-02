# Zoff TV

Zoff TV is one television application delivered to Android TV and Samsung TVs.
Both builds share the typed room/session hook, `@vibes/api`, `@vibes/models`,
and Zustand room stores. Only the renderer and packaging differ because the two
TV platforms run different application technologies:

- Android TV uses Expo, NativeWind, React Native TV focus handling, and official
  provider WebViews.
- Samsung TV requires a browser-based application package, so that target uses
  Tailwind, spatial remote navigation, and official provider iframes.

## Room sessions

Both renderers use `useTvSession` and call typed functions in `src/requests`
directly. Android TV starts from Expo's registered root. Samsung Tizen mounts
the packaged renderer from `src/tizen/main.tsx` and handles remote keys and
visibility changes on the device. Keep focus, Back and provider surfaces in
each renderer. Neither target needs Smolter or a loader/action layer.

## Visual preview

### Android TV

![Zoff TV room on Android TV](./docs/android-tv-room.png)

The queue is intentionally bounded to five visible rows. Viewers scan the QR
code to add songs and vote from another device rather than manipulating a long
queue with the television remote.

tvOS is intentionally not targeted. Apple TV does not expose a WebView, so it
cannot run YouTube's required official IFrame Player. Extracting direct YouTube
media streams is not a supported or policy-compliant replacement.

## Features

- Music and Watch selection with type-specific public rooms and generation
  prompts. Watch supports YouTube videos; Music retains its music providers.
- Join or create a room by name.
- Generate a new room and playlist from the AI prompt toggle.
- Discover public rooms, browse search results and revisit recent rooms in pages of 12.
- Keep the last 24 visits on this TV. Remote focus can prefetch a tab, filter
  or page. Recent room activity refreshes once a minute while visible.
- Live room, listener, playback, generation, and queue updates over SSE.
- Official YouTube and SoundCloud provider surfaces.
- Cast-style current track, five-song queue, listener count, votes, and a QR
  code linking directly to the room.
- Directional focus and visible focus feedback for television remotes.
- Samsung TV Skip control, including skip votes, room permissions, and request feedback.

Room type is fixed at creation. The backend applies the selected room's provider
and content rules to search, pasted links, imports and generated queues.

## Install and validate

From the repository root:

```sh
pnpm install
pnpm --filter @vibes/tv lint
pnpm --filter @vibes/tv typecheck
pnpm --filter @vibes/tv validate
```

The production API defaults to `https://zoff.me`. Override it for a reachable
local backend:

```sh
EXPO_PUBLIC_API_URL=http://192.168.1.20:8080 pnpm --filter @vibes/tv start
VITE_API_URL=http://192.168.1.20:8080 pnpm --filter @vibes/tv tizen:dev
```

## Android TV

Expo Go does not support television projects. Generate and run a development
build instead:

```sh
pnpm --filter @vibes/tv android:prebuild
EXPO_TV=1 pnpm --filter @vibes/tv android
```

The config plugin marks Leanback as required, disables the touchscreen
requirement, installs the 320×180 TV banner, and registers the Leanback launcher
activity. Use an Android TV emulator or physical Android/Google TV device.

### Expo Application Services

The Expo project is
[`@zoff-music/vibes-tv`](https://expo.dev/accounts/zoff-music/projects/vibes-tv).
Its EAS project ID and Android TV build profiles are committed without any
credentials or account secrets.

Create an installable development build or internal preview APK:

```sh
pnpm --filter @vibes/tv android:build:development
pnpm --filter @vibes/tv android:build:preview
```

Each release bumps `version` in `app.json`, `package.json` and
`tizen/config.xml` and adds a `## X.Y.Z - YYYY-MM-DD` entry with
`### Features` / `### Fixes` bullets to the top of
[CHANGELOG.md](./CHANGELOG.md). Then run
`pnpm --filter @vibes/tv release-notes`. It writes the Google Play
`fastlane/metadata/android/en-US/changelogs/default.txt`, which the store
metadata sync uploads, and the release notes in `docs/google-play.md` and
`docs/samsung-store.md` for Seller Office. The changelog test fails if any of
them is out of date.

Create the Google Play App Bundle only when preparing a release:

```sh
pnpm --filter @vibes/tv android:build:production
```

After the first App Bundle has been uploaded manually and Google Play API
credentials have been configured privately in EAS, submit the latest production
build to the internal track with:

```sh
pnpm --filter @vibes/tv android:submit
```

Never commit a Google service-account key. Samsung Tizen certificates are also
managed outside the repository and are not handled by EAS.

## Samsung TV

Build the self-contained Samsung TV web package:

```sh
pnpm --filter @vibes/tv tizen:build
```

The output is written to `apps/tv/dist/tizen` and includes `config.xml`, the
application icon, bundled MSW98UI font, JavaScript, and CSS. In Tizen
Studio:

1. Import `apps/tv/dist/tizen` as an existing Tizen web project.
2. Select the Samsung TV certificate profile for the target device.
3. Build the signed package and run it on a TV emulator or registered device.

The Tizen target uses `tizen.html` as its configured entry point and requires
the Internet privilege for the Zoff API and provider players.

The package requires Tizen 6.0 or newer. The build targets Chrome 76 and emits classic scripts because the
TV's packaged-file loader supplies no JavaScript MIME type for module scripts.
It also converts newer CSS features, including cascade layers. The build uses
`core-js-compat` to include stable polyfills needed by that browser target.
Keep `core-js` and `core-js-compat` at the same version. Assets retain content
hashes. Signing certificates remain external. The build produces an unsigned
package for Tizen Studio.

The Samsung renderer uses padding gutters and physical sibling margins instead
of CSS `gap`. Plain `:focus` borders and inset shadows show remote focus in yellow;
selected room types and toggles retain cyan borders. These rules do not depend
on flex gap, `:focus-visible`, or modern color functions. Music/Watch filters are
included in directional navigation. Skip follows the room's host/admin and skip
settings, displays vote progress when needed, and updates playback through SSE.
The landing screen initially focuses its first room, or Discover when empty,
without opening the input keyboard. The smaller white-on-black QR sits in the
bottom-right corner. It draws directly onto a canvas, with the logo centered
using flex layout. The Tizen stylesheet scans this renderer and the shared
provider controls.

The installed app uses package ID `ZoffMusic0` (Tizen requires ten characters).
YouTube playback loads `https://zoff.me/resources/tv/<id>?video=VIDEO_ID&start=SECONDS`
inside the player area. That page embeds the official YouTube
player, giving it the same `https://zoff.me/` referrer as the web app. Direct
`file:` embeds fail with error 153; a localhost wrapper fixes that error but
still causes some videos to be rejected. The hosted page does not proxy media,
and the TV app needs no local service or application-launch privilege.

For active sessions with analytics enabled, `activity=1` loads a small
listener for the official player state. The wrapper reports only playing or
inactive to the TV app. Older clients and opted-out sessions keep the
script-free page. The app sends a non-interactive analytics event every
four minutes during confirmed playback.

The unlisted path is defined once as `TV_PLAYER_PATH` in
`packages/shared/src/tv-player.ts`. It reduces casual discovery; it is not
authentication and is visible in the public source and distributed app.
The existing `/resources/` robots rule excludes the entire prefix without
listing the exact player URL. The old `/tv-player` endpoint is not retained.

**Deploy the platform's unlisted player route before installing this TV build.**
The resource uses a hashed stylesheet, permits framing from `file:` apps, and
sets `Referrer-Policy: strict-origin-when-cross-origin`. Reverse proxies must
preserve those route-specific headers. Other website routes retain their frame
protection. TV builds using localhost or the old `/tv-player` URL must be
updated too; deploying the web route alone does not update a sideloaded app.

For local web testing, run the platform server and set
`VITE_TV_PLAYER_URL=http://localhost:3001/resources/tv/<id>` for `tizen:dev`. This tests
only the wrapper, not YouTube's acceptance of the production domain.

`pnpm --filter @vibes/tv validate` checks classic-script packaging and absence
of a local service. Run the platform build followed by
`pnpm --filter @vibes/platform test` and
`pnpm --filter @vibes/serve test` for the hosted resource and
its scoped frame policy. Classic-script startup was verified on Tizen 6;
the hosted-player change still needs validation on the TV after deployment.
Individual videos remain subject to YouTube's embedding and account rules.

## Visual review

Store submission and review screenshots belong in [`docs`](./docs/README.md).
Capture both landing and active-room states at 1920×1080 after verifying focus,
text truncation, QR readability, and official provider controls.
