# Frontend Coding Rules

Non-negotiable conventions. Follow strictly.

## Required Skill Check

- Before making changes or reviewing code, check the repository's `.agents/` directory for applicable skills.
- Frontend work in this repository requires reading `.agents/skills/vibes-frontend/SKILL.md` in full before acting.
- Treat the skill and this `AGENTS.md` as cumulative, mandatory guidance. If additional applicable skills are added under `.agents/`, read those in full as well.

## Critical Rules

- **App isolation** - Each directory under `apps/` owns an independent app. Never import, re-export, read, copy or build another app's code, types, assets, manifests, tests or output, including through aliases, scripts or dynamic imports. Apps can use the declared exports of applicable `packages/`. Move genuinely shared code there. Packages must never depend on apps. Workspace tooling may coordinate independent builds and releases. Run `pnpm check:workspace` to check these boundaries. It also runs as part of `pnpm lint`.
- **No `any` type** - use explicit types, compose when needed
- **Limit Return Values** - NEVER return more than 2 values. 3 or more is strictly illegal.
- **No `@ts-ignore` or `@ts-nocheck`** - fix the type
- **No `try/catch`** - use `safeWrap`/`safeWrapAsync` from `@vibes/shared`
- **Use Biome** for ALL linting and formatting. No ESLint.
- **Tests use Vitest and TypeScript** - colocate tests with their owning app/package code and expose package-level test commands. Use Vitest Browser Mode for browser behavior. Do not add standalone `.mjs` tests or put tests in the root `scripts/` folder.
- **Run `pnpm lint`** to check both format and lint rules before committing.
- **Run `pnpm typecheck`** to verify TypeScript compilation before committing.
- **Use `@vibes/api`** for ALL API calls / SSE.
- **Only SSE hooks in `@vibes/api`** - reusable SSE subscription hooks are allowed. REST/request hooks, providers, stores, and application state orchestration are forbidden; REST capabilities remain plain React-free functions.
- **NEVER use `fetch()` or `new EventSource()`** in app code. Only `@vibes/api` clients; native API construction may inject `expo/fetch`.
- **Web routing and data** - Platform, Cast, and Admin are web-first apps. All three must use Preact and Smolter. Reads belong in `loader` or `clientLoader`, writes in `action` or `clientAction`. Components use route data and fetchers, and may subscribe to SSE through `@vibes/api`. Keep REST calls out of components.
- **Native exceptions** - Mobile, TV (Android TV and packaged Samsung Tizen), and Desktop are native app targets. Never impose Smolter, route loaders/actions, fetchers or a parallel route registry on these apps, even when the platform uses a DOM renderer. Prefer stock OS and SDK facilities and the smallest necessary platform code. Optimize cold start, CPU, memory and idle work. Reuse existing state, cancel stale requests, and release subscriptions and timers when their owner goes away.
- **Desktop** - `apps/desktop` is an independent Tauri 2 app for Windows, macOS and Linux. It builds its own UI. Prefer Rust for native behavior and controls, preserving appearance, interaction, accessibility and animations. Derive native colors from the shared theme at build time. Use the Rust loopback server (`http://localhost:3018`, no Node) and a small typed bridge (`window.zoffDesktop`). Keep the web app in `apps/platform`.
- **Native navigation** - Keep Expo Router on Mobile, the registered Expo root on Android TV, Samsung's packaged entrypoint and remote controls on Tizen, and native Tauri/Rust commands on Desktop. Native hooks call typed request functions in `src/requests` backed by `@vibes/api`.
- **Unified Build System** - Apps build through the pnpm workspace
- **Content Hashing** - All assets use content-based hashing for cache busting

## File Layout

- Platform, Cast, and Admin keep flat routes in `src/routes`. Each route has `route.tsx`, separate `loader.ts`, `clientLoader.ts`, `action.ts`, `clientAction.ts`, boundaries and revalidation modules as needed.
- Shared non-page web loaders/actions use `resources.<name>` routes: one plural word, no hyphens (for example `resources.recents`). Let discovery infer paths and IDs; see the skill for scope and module structure.
- Route-only helpers belong in that route's `utils` directory. Cross-route helpers belong in `src/utils`; constants belong in `src/constants`.
- Root modules live in `src/root`. Client hydration and server rendering use `entry.client.tsx` and `entry.server.tsx`.
- Mobile's only route tree is Expo Router's `src/app`; screens/components, hooks and typed request functions live outside it. Do not retain a parallel `src/routes` tree or native loader/action modules.
- Both TV renderers use `useTvSession` and typed requests in `src/requests`. Keep Android TV screens in `src/screens` and Samsung's entrypoint and renderer in `src/tizen`. Neither has a route tree.
- Desktop keeps Rust in `src-tauri/` and owns its entrypoint, views, components, hooks, requests, tray document and typed webview bridge under `src/`, with the Vite document at `index.html`. Keep the main window and tray independent of the Platform build.
- Shared packages are `api`, `models`, `shared`, `ui`, `serve`, `tracker` and `tailwind`. Import other packages through their declared exports, never relative source paths.
- Do not add forwarding packages or aliases that duplicate existing exports. Keep framework-required entrypoints.

## Packages

- `@vibes/api`: API client (`import { api } from '@vibes/api'`)
- `@vibes/models`: Shared types and schemas (`import { RoomV2, PlaylistItem, PlaybackStateV2 } from '@vibes/models'`)
- `@vibes/shared`: Shared utilities (`import { safeWrap, usePlaybackStore, SourceType } from '@vibes/shared'`)
- `@vibes/ui/web`: DOM UI and player components (`import { VideoPlayer, Toast } from '@vibes/ui/web'`)
- `@vibes/ui/web/smolter`: Router integrations for Platform, Admin and Cast only. Keep Desktop and shared DOM controls independent of this entrypoint.
- `@vibes/ui/native`: React Native controls and official native provider-player wrappers
- `@vibes/ui/shared`: Platform-neutral icons, formatting, playback calculations, and presentation helpers

## Error Handling

Never use try/catch. Use the wrap utilities from `@vibes/shared`:

```typescript
import { safeWrap, safeWrapAsync } from '@vibes/shared';

// Sync
const [error, result] = safeWrap(() => JSON.parse(data));
if (error) {
  // handle error
  return;
}
// use result

// Async - CRITICAL: destructure as [error, data]
const [error, data] = await safeWrapAsync(loadSomething());
if (error) {
  // handle error
  return;
}
// use data
```

**Important**: `safeWrapAsync` returns `[Error | null, T | null]` - always destructure as `[error, data]`, not `[data, error]`.
**Important**: `@vibes/api` methods already return `[error, data]`; do not wrap `api.get()`, `api.post()`, `api.put()`, or similar API calls in `safeWrapAsync`.

## API Calls

Always use `@vibes/api`:

```typescript
import { api } from '@vibes/api';

// GET request
const [error, room] = await api.v2.get('/rooms/{id}', { id: roomId });

// POST request
const [error, item] = await api.v2.post('/rooms/{id}/playlist-items', { id: roomId }, {
  sourceType: 'youtube',
  sourceId: 'dQw4w9WgXcQ',
  title: 'Never Gonna Give You Up',
  publisher: 'Rick Astley',
  thumbnailUrl: 'https://img.youtube.com/vi/dQw4w9WgXcQ/maxresdefault.jpg',
  duration: 213
});

// PUT request
const [error, playbackState] = await api.v2.put('/rooms/{id}/states', { id: roomId }, {
  action: 'play',
  positionMs: 45000
});
```

## Rendering, Data and Navigation

- Platform, Cast, and Admin use Preact and `@kasperrt/smolter/preact`. Build plugins and server APIs use the corresponding `/vite` and `/server` subpaths.
- Use Vite for web client and server builds. Express integration, compression, metrics and tracing live in `@vibes/serve`.
- Hydrate the server-rendered content with the same route data, theme and asset URLs. Do not replace existing SSR content with a mount-time loading screen.
- Load styles and font preloads in the document head. Keep browser-only behavior behind client guards.
- Preserve shared elements during navigation. Hash changes must not start page view transitions.
- On the web, use `shouldRevalidate` and targeted revalidation instead of refreshing every route after every action.
- Shared Zustand stores own room, queue and playback state. Subscribe to backend events through the SSE hooks in `@vibes/api`; do not implement parallel transports.
- SoundCloud is available only for Music rooms. Keep official YouTube and SoundCloud players and Cast SDK behavior. Desktop uses `autoplayOnly` on WebView2, WKWebView and WebKitGTK (never showing click-to-play overlays) while keeping official provider controls, branding, attribution marks, and minimum player dimensions (YouTube ≥ 200 × 200 CSS px) unobstructed. Keep active room playback running when hidden or minimized.

## Styling

Use Tailwind CSS v4 or NativeWind with dark mode support. Static presentation must not use inline styles or CSS-in-JS. React Native may use inline styles only for measured/runtime geometry, progress, or required native API style objects.
Use `classNames` from `@vibes/shared` for conditional or composed class names. Do not interpolate class names with template strings.

```tsx
// Good - with dark mode support
<button className="bg-white text-gray-900 dark:bg-gray-800 dark:text-white px-4 py-2 rounded-lg transition-colors duration-200">

// Glass morphism pattern (existing design language)
<div className="glass p-4 rounded-xl hover:shadow-retro active:scale-95 transition-all">

// Responsive design
<div className="text-sm md:text-base lg:text-lg">

// Bad
<button style={{ backgroundColor: 'purple' }}>
```

## Component Guidelines

- Props interfaces defined above component
- Destructure props in function signature
- Export named components; framework route and entrypoint files may use required default exports
- Support dark mode
- Include proper focus states for accessibility
- Do not use ternaries to render JSX or DOM element branches. Use explicit `&&` conditions for each branch. Ternaries are allowed for scalar props, labels, and computed values.
- Do not explicitly pass `undefined` to JSX props. Use a conditional JSX spread to omit optional attributes.

```typescript
import { classNames } from '@vibes/shared';

interface ButtonProps {
  variant: 'primary' | 'secondary';
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
}

export function Button({ variant, children, onClick, disabled }: ButtonProps) {
  return (
    <button
      className={classNames(
        'px-4 py-2 rounded-lg font-medium transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 dark:focus:ring-offset-gray-800',
        variant === 'primary'
          ? 'bg-primary text-white hover:bg-primary-dark dark:bg-primary-light dark:hover:bg-primary' 
          : 'bg-gray-200 text-gray-900 hover:bg-gray-300 dark:bg-gray-700 dark:text-white dark:hover:bg-gray-600',
        disabled && 'opacity-50 cursor-not-allowed',
      )}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
}
```

## Room Modes

Handle different room modes in the UI:

```typescript
// Server mode: Server controls playback automatically
if (room?.mode === 'server') {
  // Show play/pause controls for all users
  // Show skip voting UI
}

// Host mode: Only host can control playback
if (room?.mode === 'host') {
  if (room.hostId === userId || isAdmin) {
    // Show full playback controls
  } else {
    // Show limited UI (add songs, vote)
  }
}
```

## Casting Integration

Use the platform Cast store and its SDK service for discovery, connection and playback. Preserve the local receiver emulator used for development. Native apps use the official native Cast SDK. Do not replace either integration with custom media transport.

## Releases and Changelogs

Desktop, Mobile and TV are released by bumping their version. Every version bump
must ship its release notes in the same change:

1. Bump the version everywhere it is declared:
   - Desktop: `pnpm --filter @vibes/desktop version:set X.Y.Z`.
   - Mobile: `apps/mobile/app.json` and `apps/mobile/package.json`.
   - TV: `apps/tv/app.json`, `apps/tv/package.json` and `apps/tv/tizen/config.xml`.
2. Add a `## X.Y.Z - YYYY-MM-DD` entry at the top of that app's `CHANGELOG.md`,
   with `### Features` and/or `### Fixes` bullet lists. Summarise everything
   that changed for that app since its previous version, including shared
   package changes. Write each bullet for people using the app: it is published
   as store and in-app "What's New" text. Leave out internal refactors, CI and
   tooling.
3. For Mobile and TV, run `pnpm --filter @vibes/mobile release-notes` or
   `pnpm --filter @vibes/tv release-notes`. These write the App Store, Google
   Play and Samsung "What's New" files from the changelog. Never edit
   `releaseNotes` in `store.config.json`, `changelogs/default.txt` or the
   listing docs' release notes by hand.
4. Desktop needs no extra step. The update feed and Settings › About › What's
   New read the changelog at build time, and a release without an entry fails.

The changelog tests in each app fail until the newest entry matches the app
version and the generated store files are current.

## Development Workflow

1. **Type Safety**: Run `pnpm typecheck` before committing
2. **Code Quality**: Run `pnpm lint` for formatting and linting
3. **API Integration**: Use `@vibes/api` for all API calls
4. **Error Handling**: Use `safeWrap`/`safeWrapAsync` utilities
5. **State Management**: Use Zustand stores for global state
6. **Styling**: Use Tailwind CSS v4 with dark mode support
7. **SSR**: Test both server-side rendering and client hydration
