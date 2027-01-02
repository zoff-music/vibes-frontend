---
name: vibes-frontend
description: Build, refactor, review, or debug the Vibes TypeScript frontend monorepo, including Preact + Smolter SSR web apps, the Tauri 2 desktop app, Expo mobile and Android TV apps, Samsung Tizen TV, Chromecast, shared UI platform boundaries, API integration, Biome, Tailwind, and NativeWind.
---

# Vibes Frontend

Apply these repository-specific rules together with `AGENTS.md`.

## Public Repository References

- Keep documentation and skill guidance portable: identify related repositories by their GitHub owner/name, never by a contributor's local filesystem path.
- Do not mention private repositories, private deployment configuration, or private checkout layouts in this public repository.

## Workflow

1. Identify the target runtime before editing: DOM web, Tauri desktop, native mobile, Android TV, Tizen TV, or Cast.
2. Read the target app's README, nearby code, and package exports.
3. Preserve the `@vibes/ui/web`, `@vibes/ui/native`, and `@vibes/ui/shared` boundaries.
4. Keep routes and entrypoints thin; move workflows into hooks and substantial rendering into components or screens.
5. Run `pnpm lint`, `pnpm typecheck`, and the target app's `validate` or focused tests.

## Workspace Map

- `apps/platform`: primary Preact + Smolter SSR room application, including the paired controller at /remotes and iframe player at /embed.
- `apps/admin`: Preact + Smolter SSR administration application.
- `apps/cast`: Preact + Smolter Chromecast receiver using client loaders/actions.
- `apps/desktop`: independent Tauri 2 app for Windows, macOS and Linux with its own client, in-process Rust loopback server (`http://localhost:3018`, no Node), native menus, floating player window and typed webview bridge.
- `apps/raycast`: standalone Raycast extension.
- `apps/mobile`: native-only Expo Router app for iOS and Android phones/tablets.
- `apps/tv`: one TV product with a shared session layer, delivered through an Expo Android TV renderer and a Samsung TV DOM renderer.
- `packages/api`: the transport package and the only package that owns `wiretyped`, backend REST calls, typed request capabilities, SSE plumbing, and narrowly scoped reusable SSE hooks.
- `packages/models`: shared Valibot schemas and derived domain types.
- `packages/shared`: platform-neutral utilities, hooks, stores, constants, and safe wrappers.
- `packages/ui/web`: DOM components and provider players.
- `packages/ui/native`: React Native primitives and official native provider-player wrappers shared by mobile and Android TV.
- `packages/ui/shared`: icons, fonts, provider metadata, formatting, playback calculations, and other renderer-neutral presentation behavior.
- `packages/serve`: shared SSR server, metrics, and tracing utilities.
- `packages/tracker`: browser analytics and navigation tracking.
- `packages/tailwind`: shared CSS, themes and Tailwind configuration.

## Platform Boundaries

- Import DOM renderers from `@vibes/ui/web`. Only Platform, Cast and Admin may use `@vibes/ui/web/smolter` for router integrations. Keep the base DOM exports independent of Smolter.
- Import React Native renderers only from `@vibes/ui/native`.
- Put behavior that has no DOM or React Native dependency in `@vibes/ui/shared`.
- Each directory under `apps/` owns an independent app. Never import, re-export, read, copy or build another app's code, types, assets, manifests, tests or output, including through aliases, scripts or dynamic imports. Apps can use the declared exports of applicable `packages/`. Move genuinely shared code there. Packages must never depend on apps. Workspace tooling may coordinate independent builds and releases. Run `pnpm check:workspace` to check these boundaries. It also runs as part of `pnpm lint`.
- Move a control into `@vibes/ui/native` only when mobile and Android TV genuinely share its behavior and presentation contract. Keep phone sheets, system tabs, TV focus layouts, and other platform-specific composition inside their apps.
- Use official provider players and SDKs. Never extract media streams to bypass platform limits.

## Native app exceptions

- Mobile, TV (both Android TV and packaged Samsung Tizen) and Desktop are exempt from the web routing and data conventions. Never introduce Smolter, a loader/action layer, route fetchers or a second navigation registry in these apps. A WebView or DOM renderer does not change this rule.
- Prefer the platform’s stock controls, navigation, lifecycle, storage, networking adapters and media APIs. Use the least additional code needed to preserve accessibility, playback and remote controls. Keep all backend requests and SSE on the typed `@vibes/api` boundary.
- Optimize for fast cold start, low CPU and memory use. Render from local state first, defer work for inactive screens, avoid duplicate polling and subscriptions, and release timers, requests and listeners when no longer needed. Preserve intentional background playback. Check the affected release build and measure startup, CPU and memory on the target when making performance claims.
- Use Expo Router on Mobile, a single shared TV session with renderer-specific entrypoints, and Rust/Tauri commands and OS facilities in Desktop. Native hooks call typed request functions in `src/requests` backed by `@vibes/api`.

## Mobile

- Treat `apps/mobile` as Android/iOS only. Do not add Expo web config, `react-dom`, `react-native-web`, a web script, or favicon assets.
- Expo Router is the only navigation router in mobile. Do not add a custom native router, a route registry, or a Smolter data-router layer. Keep API orchestration in app hooks and typed request handlers. Shared request helpers handle cancellation. Track pending state only where a control or screen uses it.
- Keep Expo Router files under `apps/mobile/src/app` as the only native route tree. They compose screens directly, not adapters to a second `src/routes` tree. Default exports are allowed where Expo Router requires them. Native requests use descriptive functions in `src/requests`, not route-shaped loader/action modules.
- Put screen fragments in `src/components`, stateful workflows in `src/hooks`, API construction in `src/lib`, and room-wide state in providers.
- Split independent workflows out of `AppProvider`; do not turn the provider into a collection of unrelated API state machines.
- Inject `expo/fetch` only while constructing the shared API client. Native runtime hooks compose React-free request capabilities and may consume reusable SSE hooks from `@vibes/api`; screens and components must not call endpoints directly.
- Persist tokens and preferences with Expo SecureStore, not browser storage.
- Preserve native system tabs, sheets, safe areas, tablet layouts, Cast behavior, QR scanning, and background playback.
- Use a config plugin under `apps/mobile/plugins` for generated native-project mutations. Do not commit generated `ios` or `android` projects or stray root Expo config files.

## TV

- Android TV retains Expo’s registered root component and its single-screen room flow; do not add a custom router or route registry.
- Both TV targets use typed functions in `src/requests` directly. Neither has a route tree. Android TV screens live in `src/screens`.
- Android TV uses Expo, `react-native-tvos`, NativeWind, directional focus, and `@vibes/ui/native`.
- Samsung TVs use the packaged SDK’s DOM runtime. Mount the renderer directly from `src/tizen/main.tsx`. Keep CSS, remote focus, hardware Back, `config.xml`, and store packaging under `apps/tv`.
- Share app-owned domain hooks between the TV renderers, not UI trees. Keep REST capabilities in `@vibes/api` React-free; reusable SSE lifecycle hooks may also live there.
- Keep the cross-renderer room lifecycle in `useTvSession` with an exported `TvSession` contract. Keep provider surfaces, queue measurement, and focus/navigation in renderer-specific components.
- Design TV screens for ten-foot viewing: large type, strong focus feedback, bounded queues, and no touch-only interaction.
- Verify Leanback launcher metadata, touchscreen optionality, banner assets, and directional focus after Android TV prebuild.

## Web and SSR

- Platform, Cast, and Admin are web-first. Smolter is required in all three, including the client-only Cast receiver. Put REST reads in `loader` or `clientLoader`, and writes in `action` or `clientAction`.
- Components may trigger route data APIs through fetchers and may subscribe to SSE through `@vibes/api`; they must not execute REST calls inline.
- Keep flat routes in `src/routes`. Put each loader, client loader, action, client action, boundary and revalidation hook in its own file; re-export it from `route.tsx`. Route-local helpers go in `utils`; cross-route helpers go outside routes.
- Use `getServerApi()` in server loaders/actions and `useFetcher` or `fetcher.Form` for route mutations.
- Keep browser-only APIs behind client guards and prevent hydration mismatches.
- Preserve content-hashed assets and the pnpm workspace build system.

## Desktop (Tauri)

- `apps/desktop` (`@vibes/desktop`) uses Tauri 2 on Windows, macOS and Linux. Prefer Rust for desktop behavior and standalone controls that preserve the shared layout, animations, keyboard interaction and accessibility. Derive native colors from the shared theme at build time. Build Desktop's own main window and tray from local entrypoints. Keep Desktop views, components, hooks and native integration in `apps/desktop/src`. Share reusable UI, stores and API capabilities through packages. Do not create a `src/routes` tree.
- Keep native Rust commands (`src-tauri/src/`), dynamic native menus, `NSSharingServicePicker`, login items, media-key shortcuts, window bounds, the loopback-only Rust asset/API server (`src-tauri/src/server.rs`), and the desktop shell document (`src/shell.ts`) inside `apps/desktop`. Render the main window's chrome from local data immediately and load remote data only for active views. Never reintroduce a Node runtime. Grant capabilities per command, never `core:default`.
- Restrict the typed bridge (`window.zoffDesktop`, built from `src/bridge.ts`) to the app's exact loopback origin (`http://localhost:3018`) and top-level app windows; never expose it to provider iframes.
- Keep desktop modals (such as Settings and Add Song / Add Video) floating over the live workspace so opening them never shifts the layout or shrinks the active player to PiP.
- In Add Song / Add Video, search one active source at a time (YouTube or SoundCloud); never fire both providers simultaneously. Show SoundCloud only in Music rooms (with an `Off` badge + link to Room Settings when disabled for that room) and never in Watch rooms.
- Keep active room playback running when hidden or minimized. Preserve persistent website storage, single-instance launching (`--route=/path`), floating player window behavior, and `autoplayOnly` playback (never render click-to-play overlays on desktop while keeping official YouTube/SoundCloud players, attribution marks, and minimum player dimensions unobstructed).
- Build and check the TypeScript shell/bridge with `pnpm --filter @vibes/desktop validate` (cross-platform, no Rust required) and include native Rust checks on macOS with `pnpm --filter @vibes/desktop validate:native` or `pnpm --filter @vibes/desktop build`.

## API and Errors

### Web resource routes

- Shared application-level loaders/actions serving multiple routes or global UI, without a navigable page, belong in `resources.<name>` file routes. The name is one plural word without hyphens: `resources.profiles`, `resources.remotes`, `resources.recents` resolve to `/resources/profiles`, `/resources/remotes`, `/resources/recents`.
- Page-specific data handlers remain alongside their owning page. A global dialog or provider does not justify a standalone page-shaped action URL. Actual navigable pages are not resource routes.
- Keep separate `loader.ts`, `clientLoader.ts`, `action.ts`, and `clientAction.ts` files as applicable, with thin route exports. Discovery infers paths and IDs; do not add manual overrides or empty UI components for resource modules.
- Route-local helpers belong under the route's `utils`; cross-route helpers remain outside `routes`.
- These route conventions apply only to Platform, Cast, and Admin. Resources use `@vibes/api`. Do not add a router or transport implementation.

### Transport boundaries

- `@vibes/api` may export reusable hooks only for SSE subscription lifecycle. REST/request hooks, providers, stores, and application state orchestration are forbidden.
- Keep REST capabilities, clients, error helpers, and SSE transport functions React-free. SSE hooks may own effects, callback refs, subscription cleanup, and reconnection notification, but state updates remain callback-driven and app-owned.
- Use exports from `@vibes/api` for every backend call and SSE subscription.
- Never call `fetch`, instantiate `EventSource`, or import `wiretyped` outside approved API-client construction.
- Do not wrap `@vibes/api` calls; they already return `[error, data]`.
- Use `safeWrap` or `safeWrapAsync` from `@vibes/shared` instead of `try/catch`.
- Destructure `safeWrapAsync` as `[error, data]`.
- Put request/response schemas and derived types in `@vibes/models`.

## TypeScript and Components

- Use Biome, single quotes, 2-space indentation, explicit types, and early returns. Group related hook declarations together; separate logical phases with a blank line.
- Import other workspace packages through their declared aliases. Remove unused code and redundant forwarding wrappers after checking framework entrypoints and runtime references.
- Do not use `any`, `@ts-ignore`, `@ts-nocheck`, broad suppressions, or more than two return values.
- Define props above components and use named exports, except framework-required route/entrypoint defaults.
- Do not render JSX branches with ternaries. Ternaries are allowed for scalar labels, props, and computed values.
- Omit optional JSX attributes with conditional spreads instead of passing `undefined`.

## Styling and Accessibility

- Use Tailwind v4 for DOM apps and NativeWind for React Native apps.
- Keep classes statically discoverable and compose them with `classNames` from `@vibes/shared`.
- Use classes for all static spacing, sizing, color, typography, borders, positioning, and layout.
- Use inline React Native styles only for measured/runtime geometry, percentage progress, native API style objects, or focus transforms that cannot be static classes.
- Prefer built-in utilities over arbitrary values.
- Preserve dark mode, accessible names/roles, visible focus, loading states, safe areas, and target-specific interaction behavior.

## Releases

- Releasing Desktop, Mobile or TV means bumping the version. In the same change,
  add a `## X.Y.Z - YYYY-MM-DD` entry at the top of `apps/<app>/CHANGELOG.md`
  with user-facing `### Features` / `### Fixes` bullets covering everything
  since the previous version. Follow AGENTS.md "Releases and Changelogs".
- Mobile and TV store "What's New" text is generated from the changelog with
  `pnpm --filter @vibes/mobile release-notes` and
  `pnpm --filter @vibes/tv release-notes`; commit the generated files.
- Desktop embeds the running version's notes and publishes the new version's
  notes in the update feed from the changelog; no manual notes step exists.
- Parse or format changelogs only through `@vibes/shared/changelog`.

## Validation

- Write new regression tests in TypeScript using Vitest, colocated with the owning app or package code. Use Vitest Browser Mode for browser behavior and package-level test scripts for execution and CI. Do not add standalone `.mjs` tests or place tests under the root `scripts/` directory.

- After native testing, shut down every simulator or emulator started for the task. Stop temporary baseline build/dev processes too; preserve the user’s requested development servers.

Run from the repository root:

```sh
pnpm lint
pnpm typecheck
```

Also run the target validation command, for example:

```sh
pnpm --filter @vibes/desktop validate
pnpm --filter @vibes/mobile validate
pnpm --filter @vibes/tv validate
```
