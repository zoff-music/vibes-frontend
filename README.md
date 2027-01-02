<p align="center">
  <img src="apps/platform/public/logo.png" alt="Zoff logo" width="192">
</p>

# Vibes Frontend

This is the TypeScript workspace for [Zoff](https://zoff.me). Share a room link
to [listen to music together](https://zoff.me/discovery/listening) or
[watch YouTube in sync](https://zoff.me/discovery/watching). Anyone can join
for free, add to a [shared queue](https://zoff.me/discovery/queue) and vote on
what plays next. Use a browser or [get the Zoff apps](https://zoff.me/discovery/apps).

## Development runtimes

Platform, Cast, and Admin use Preact and `@kasperrt/smolter/preact`, with flat
route modules under each app's `src/routes`. Smolter owns route matching,
data requests, revalidation, and hydration. `@vibes/serve` supplies
Express hosting, metrics, and Vite integration.

Mobile uses Expo Router for native tabs, sheets, deep links, and screen navigation.
Android TV uses Expo's root component and its existing single-screen room flow.
Samsung Tizen mounts the TV renderer directly. Mobile and both TV renderers use
typed request functions from app hooks. Desktop uses native Rust/Tauri commands
and embeds the existing Platform pages. None of these native targets adds a
Smolter router or a loader/action layer.

| App | Command | Local URL |
| --- | --- | --- |
| Platform | `pnpm --filter @vibes/platform dev` | http://127.0.0.1:3001/ |
| Admin | `pnpm --filter @vibes/admin dev` | http://127.0.0.1:3005/admin/login |
| Platform · Embed | `pnpm --filter @vibes/platform dev` | http://127.0.0.1:3001/embed/ROOM |
| Platform · Remote | `pnpm --filter @vibes/platform dev` | http://127.0.0.1:3001/remotes/join |
| Cast | `pnpm --filter @vibes/cast dev` | http://127.0.0.1:3003/casting/receiver/ |
| Tizen | `pnpm --filter @vibes/tv tizen:dev --port 3008` | http://127.0.0.1:3008/tizen.html |
| Desktop | `pnpm --filter @vibes/desktop start` | http://localhost:3018/ (Tauri desktop window) |
| Mobile | `pnpm --filter @vibes/mobile start --port 8081` | Native development client |
| Android TV | `pnpm --filter @vibes/tv start --port 8082` | Native development client |

Local web requests use each Vite server's `/api` proxy to `https://zoff.me`.
SSR uses the same backend through `VITE_API_URL_INTERNAL`. Development links
between web apps select the corresponding local port. Native applications keep
their existing backend configuration. Cast receiver sessions and native playback
require their respective devices or development clients.

Run `pnpm lint`, `pnpm typecheck`, `pnpm build`, and
`pnpm --filter @vibes/shared test:navigation` to check the workspace.

On pushes to `main` in `zoff-music/vibes-frontend`, `release.yaml` detects
which apps changed. Web, native source and desktop releases share the same
Semgrep scan, dependency audit and tests. Pull requests run checks separately.
Release images require successful checks. Web builds use the production
`ASSET_ORIGIN`, while Desktop embeds the local assets already built for tests.

A desktop version bump also publishes the [desktop release inputs](apps/desktop/README.md#release-pipeline).
Flux pins their digest and the self-hosted Linux VM builds and signs the
apps and Raycast downloads. The manual `desktop-release.yaml` entry point on
`main` runs just the desktop release path and leaves published versions intact.

## Applications

The workspace contains seven apps. Platform also serves the Embed and Remote
documents from its own routes and assets. The
[system diagram](https://github.com/zoff-music/vibes-backend/blob/main/docs/ARCHITECTURE.md)
shows how the clients connect to the Go API, providers and storage.

| Application | Runtime and purpose |
| --- | --- |
| [Platform](apps/platform/README.md) | Preact and Smolter SSR for rooms, discovery, queues, chat, party view, [Embed](apps/platform/docs/embed.md) and [Remote](apps/platform/docs/remote.md) |
| [Admin](apps/admin/README.md) | Separate Preact + Smolter SSR app for protected global administration and usage views |
| [Cast](apps/cast/README.md) | Preact receiver using Smolter client loaders and actions in the Google Cast runtime |
| [Desktop](apps/desktop/README.md) | Tauri 2 shell with embedded Platform, native menus, a floating player, launcher commands and signed updates for macOS, Windows and Linux |
| [Raycast](apps/raycast/README.md) | macOS extension for searching, adding and skipping through the active Desktop player’s local socket |
| [Mobile](apps/mobile/README.md) | Native-only Expo Router app for iOS and Android phones and tablets |
| [TV](apps/tv/README.md) | One TV product with an Expo Android TV renderer and a DOM-based Samsung Tizen renderer |

Features depend on the target runtime and enabled providers. Playback uses
official provider players; autoplay, embedding, and Cast availability remain
subject to browser, device, and provider restrictions.

## What Zoff Provides

- Rooms with their own settings, optional administrator passwords, public
  discovery, and private link sharing.
- Shared queues, votes, playlist imports, and prompt-based playlist generation.
- Server-mode playback progression or host-mode control, with room-level
  permissions for adding and skipping.
- Live chat and room activity, with a per-device chat toggle.
- Replayable SSE and compact queue updates across supported clients.
- Share links and QR codes, configurable embeds, paired remote controls, and Cast.
- [Agent access](https://zoff.me/settings/agents) for managing a browser session’s
  MCP key and delegating its room permissions.
- A shared visual language with light/dark themes, accessible controls, and
  layouts adapted to touch, keyboard, and TV remote input.

## Shared Packages

| Package | Responsibility |
| --- | --- |
| `@vibes/api` | React-free REST capabilities, typed transport/error handling, SSE plumbing, and reusable SSE lifecycle hooks |
| `@vibes/models` | Valibot schemas and derived domain types |
| `@vibes/shared` | Renderer-neutral hooks, stores, constants, and safe-wrap utilities |
| [`@vibes/tracker`](./packages/tracker/README.md) | Browser visits, page views, active time, impressions, clicks, scroll depth and room conversion |
| `@vibes/ui/web` | DOM controls and provider players |
| `@vibes/ui/native` | Shared React Native controls and provider-player wrappers |
| `@vibes/ui/shared` | Renderer-neutral presentation, icons, and formatting |
| `@vibes/serve` | Node/Express serving, compression, metrics, and tracing |
| `@vibes/tailwind` | Shared Tailwind configuration, theme tokens, and fonts |

Apps do not import one another's UI. Platform, Cast, and Admin put REST
reads and mutations in Smolter loaders/client loaders and actions/client actions.
Native workflows compose the shared API from app-owned hooks.
Components can trigger fetchers and subscribe to SSE without owning raw HTTP calls.

## Development

Use the Node engine and exact pnpm version pinned in [package.json](package.json).
Install with the committed lockfile; do not independently upgrade tooling to
follow this README.

```bash
pnpm install --frozen-lockfile
pnpm dev                                  # Platform including Embed and Remote, port 3001
pnpm --filter @vibes/cast dev               # Cast, port 3003
pnpm --filter @vibes/desktop start          # Tauri desktop app (requires Platform build)
pnpm --filter @vibes/mobile start          # Native mobile Metro server
pnpm --filter @vibes/tv start              # Native Android TV Metro server
pnpm --filter @vibes/tv tizen:dev           # Samsung TV browser preview
```

Configure each app's environment using its README. Run the
[backend](https://github.com/zoff-music/vibes-backend) with PostgreSQL and Redis;
apply the [migrator](https://github.com/zoff-music/vibes-migrator) first.
See [local Cast development](docs/local-cast-development.md) for sender/receiver setup.

Embed URLs support `player`, `playlist`, `skip`, `vote`, `theme`, and `autoplay`.
By default, the media players load when a visitor presses Play. Enabling
autoplay requests audible playback on load. Browsers can still require a
click. Configure `EMBED_BASE_PATH` on Platform to change the default `/embed`
mount point.

## Validation and Delivery

```bash
pnpm lint
pnpm typecheck
pnpm build
pnpm --filter @vibes/mobile validate
pnpm --filter @vibes/tv validate
```

The root build covers the web applications and Tizen bundle. It does not build,
submit, or publish native binaries. Mobile and Android TV use their app-specific
Expo/EAS configuration and release instructions; Tizen has separate packaging
and signing. A documentation change alone does not require a native release.

Web apps use content-hashed assets. Platform and Admin provide SSR.
Cast and Tizen use client-side DOM runtimes. Shared styles use Tailwind v4
on DOM and NativeWind on native targets. Biome and TypeScript enforce workspace
quality, alongside API-boundary checks.

Read [AGENTS.md](AGENTS.md) and the
[frontend skill](.agents/skills/vibes-frontend/SKILL.md) before contributing.
The backend [architecture](https://github.com/zoff-music/vibes-backend/blob/main/docs/ARCHITECTURE.md)
and [flows](https://github.com/zoff-music/vibes-backend/blob/main/docs/FLOWS.md)
describe the cross-repository contracts.

## Static asset origin

Web builds accept `ASSET_ORIGIN`, for example `https://assets.example.com`.
Leave it empty to use same-origin files. The production workflows pass the
`ASSET_ORIGIN` GitHub Actions variable to each Docker build; changing it requires
rebuilding and deploying the affected apps. This does not change API URLs,
SSE subscriptions, router paths, manifests used for route discovery, or cookies.

The three web builds share one origin.

| App | Built assets |
| --- | --- |
| Platform (including Remote and Embed) | `/assets/` |
| Admin | `/admin/assets/` |
| Cast | `/casting/receiver/assets/` |

Public images use each app's base path. Imported images, CSS, fonts and dynamic
chunks use Vite's generated URLs. `EMBED_BASE_PATH` sets the iframe route
mount at runtime and leaves the shared asset URLs unchanged. Native and packaged TV builds are
unchanged. Cast retains its legacy JavaScript and CSS targets.

SSR responses preconnect to the asset origin while loaders run. Each root
preloads its own stylesheet and modules. Embed uses local fonts to avoid
downloading font files. Cast provides the matching document hint. This
lets the browser start the separate asset connection before discovering later
chunks, without moving document or data requests away from the application.

Set the web servers' runtime `ASSET_HOST` to the asset hostname. Requests on
that host serve static files only, with anonymous cross-origin access for
modules and fonts; missing files, HTML, API and data routes never fall through
to SSR. Hashed files retain immutable one-year caching and prebuilt compression;
unhashed public images have a one-hour cache lifetime. Do not route APIs or SSE
through the asset host or proxy the application's main hostname to enable this.

Roll out server support first with an empty `ASSET_ORIGIN`, then verify the
asset host's DNS, TLS, CORS, compression and app prefixes. Only then enable the
build variable. To roll back asset URLs, clear that variable and rebuild. Keep
the asset host available for already-open pages. CDN caching is not permanent
storage: it does not by itself guarantee retention of previous build files.


## Production deployment updates

Platform, Cast, and Admin use the [Smolter](https://github.com/kasperrt/smolter)
version pinned in the shared pnpm catalog.

Platform and Admin hydrate their server-rendered documents. Their servers use
`staticRoutes` once per build for data requests and prepare preload links once
per route pattern. Dynamic room and remote URLs share the links for their
pattern. Loader results and URL parameters remain request-specific. File
routes with a server loader and no client loader can start their data request
while the page module downloads, including pages that export metadata.

Cast mounts into an empty root with `hydrate: false`. Keep the startup
indicator outside that root so the receiver can omit document hydration
from both modern and legacy bundles.

Platform, Admin and Cast each emit a per-build
`_vibes-manifest.json`. The shared Express host serves it with
`Cache-Control: no-store`, including on the configured asset hostname. HTML is
revalidated; content-hashed assets remain immutable. A CDN must honor these
headers and deploy each manifest alongside its matching HTML and assets.

Smolter checks this manifest before path/query navigation and Back/Forward. A
changed version reloads the destination using the new build. Missing lazy chunks
trigger another check to cover deployments racing with navigation. Failed checks
continue normal routing, and a per-build session marker prevents reload loops.
Hash links do not check; mutations are never replayed. There is no background polling.

Mounting receives the deployment options before the first lazy route import.
Recovery still requires the entry script to load; retain previous hashed assets
through rollouts. A missing entry script cannot execute recovery code.

Platform prerenders the FAQ and seven discovery guides during the production build. The server serves these public guides as static HTML. Other routes use SSR.

Platform, including Embed and Remote, uses `/_vibes` for route data. Admin
uses `/admin/_vibes`. Vite-generated transports and the Express adapter must agree.
Data responses use `Cache-Control: private, no-store`, including failures and
mutations. Cast and packaged Tizen use client handlers, not server transport.

Production SSR streams the shell while optional homepage statistics and room
lists resolve. Hydration starts after the document stream completes; this is
not progressive hydration. Development HTML transformation buffers, so measure
streaming with production builds. Keep `preact-render-to-string >=6.8.1`.
SSR hydration entries and modulepreloads use the build's asset base, including
the configured CDN origin; data requests remain on the application origin.

Development uses Vite HMR and route discovery updates; no deployment checks run.
Packaged Tizen and native apps do not use this web deployment mechanism.

## Tests

Run `pnpm test` from the workspace root. It builds the Platform and Tizen
artifacts needed by integration tests, then runs every app/package Vitest
suite, including the UI browser tests and Chromium/WebKit player integration.
Install the test browsers locally with `pnpm exec playwright install chromium webkit`.
Use `pnpm --filter @vibes/ui test` (or another package) for focused runs after
the required build artifacts exist. `pnpm test:watch` starts Vitest watch mode.

The PR workflow has one **Test** step running lint, typechecking and `pnpm test`
concurrently, waiting for all three and failing if any fails. Workspace lint and
typechecks also run in parallel without dependency-order barriers; typechecking
includes the migrated test sources. Tests are TypeScript files
owned by their apps/packages; standalone `.mjs` tests and Node test-runner
imports are rejected by a convention regression test. The external-provider
soak cases are discovered but skip unless four explicit `PLAYER_TRACKS` are
supplied; deterministic provider playback coverage always runs in both engines.

Unexpected lint, build and test warnings fail validation. The DOM bundler only
ignores Motion's dependency-owned React Server Component marker and ineffective
dynamic imports in the intentionally combined SSR graph; client graph warnings
still fail. Tests use four isolated workers, with the CPU-throttled UI browser
suite scheduled separately. New PR pushes cancel older PR runs. Dependency
audit shares the test job's installation; Semgrep remains a separate scan.
Main releases validate once, then build only affected application images.
